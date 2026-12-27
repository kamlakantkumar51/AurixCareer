import prisma from '../config/db.js';
import { searchJobs } from '../services/jobProvider.js';
import { calculateMatchScore } from '../services/jobMatcher.js';

export const getRecommendedJobs = async (req, res) => {
  try {
    const userId = req.user.id;
    const profile = await prisma.studentProfile.findUnique({
      where: { userId },
      include: { skills: { include: { skill: true } } }
    });

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    const targetRole = profile.targetRole || 'Software Engineer';
    const location = profile.location || 'Remote';

    // Fetch from provider
    const { data: jobs, source } = await searchJobs(targetRole, location, 1);

    // Calculate match scores
    const scoredJobs = jobs.map(job => {
      const match = calculateMatchScore(job, profile);
      return {
        ...job,
        matchScore: match.score,
        matchReason: match.reason,
        missingSkills: match.missingSkills
      };
    });

    // Sort by match score descending
    scoredJobs.sort((a, b) => b.matchScore - a.matchScore);

    res.status(200).json({ success: true, count: scoredJobs.length, source, data: scoredJobs });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getJobsSearch = async (req, res) => {
  try {
    const { q, location, page } = req.query;
    const { data: jobs, source } = await searchJobs(q || 'Developer', location || 'Remote', page || 1);
    
    // We can also calculate match scores here if req.user exists, but for plain search we might just return the jobs
    res.status(200).json({ success: true, count: jobs.length, source, data: jobs });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const saveJob = async (req, res) => {
  try {
    const userId = req.user.id;
    const jobId = req.params.id;
    const { title, company, location, type, mode } = req.body; // Passed from frontend if external
    
    const profile = await prisma.studentProfile.findUnique({ where: { userId } });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    
    // Check if job exists in our DB (might be external)
    let job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job && title && company) {
      // Find or create external recruiter/company
      const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
      if (admin) {
        let extCompany = await prisma.company.findFirst({ where: { name: company } });
        if (!extCompany) extCompany = await prisma.company.create({ data: { name: company, description: 'External', website: '' } });
        
        let extRec = await prisma.recruiterProfile.findFirst({ where: { companyId: extCompany.id } });
        if (!extRec) extRec = await prisma.recruiterProfile.create({ data: { userId: admin.id, companyId: extCompany.id, firstName: 'External', lastName: 'Recruiter', position: 'External' } });
        
        job = await prisma.job.create({
          data: {
            id: jobId,
            title,
            description: 'External Job',
            location: location || 'Remote',
            type: type || 'FULL_TIME',
            mode: mode || 'REMOTE',
            companyId: extCompany.id,
            recruiterId: extRec.id,
            status: 'OPEN'
          }
        });
      }
    }

    const existing = await prisma.savedJob.findUnique({
      where: { jobId_studentProfileId: { jobId, studentProfileId: profile.id } }
    });

    if (existing) {
      await prisma.savedJob.delete({ where: { id: existing.id } });
      return res.status(200).json({ success: true, message: 'Job unsaved' });
    }

    if (job) {
      const saved = await prisma.savedJob.create({
        data: { jobId, studentProfileId: profile.id }
      });
      return res.status(201).json({ success: true, data: saved });
    }
    
    return res.status(400).json({ success: false, message: 'Job not found in system.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const applyJob = async (req, res) => {
  try {
    const userId = req.user.id;
    const jobId = req.params.id;
    const { matchScore, title, company, location, type, mode } = req.body;
    
    const profile = await prisma.studentProfile.findUnique({ where: { userId } });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    
    let job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job && title && company) {
      // External job handling
      const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
      if (admin) {
        let extCompany = await prisma.company.findFirst({ where: { name: company } });
        if (!extCompany) extCompany = await prisma.company.create({ data: { name: company, description: 'External', website: '' } });
        
        let extRec = await prisma.recruiterProfile.findFirst({ where: { companyId: extCompany.id } });
        if (!extRec) extRec = await prisma.recruiterProfile.create({ data: { userId: admin.id, companyId: extCompany.id, firstName: 'External', lastName: 'Recruiter', position: 'External' } });
        
        job = await prisma.job.create({
          data: {
            id: jobId,
            title,
            description: 'External Job',
            location: location || 'Remote',
            type: type || 'FULL_TIME',
            mode: mode || 'REMOTE',
            companyId: extCompany.id,
            recruiterId: extRec.id,
            status: 'OPEN'
          }
        });
      }
    }

    if (job) {
      const application = await prisma.application.upsert({
        where: { jobId_studentProfileId: { jobId, studentProfileId: profile.id } },
        update: { status: 'APPLIED', matchScore },
        create: {
          jobId,
          studentProfileId: profile.id,
          status: 'APPLIED',
          matchScore
        }
      });
      return res.status(201).json({ success: true, data: application });
    }

    return res.status(400).json({ success: false, message: 'Job not found in system.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getSavedJobs = async (req, res) => {
  try {
    const userId = req.user.id;
    const profile = await prisma.studentProfile.findUnique({ where: { userId } });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    
    const savedJobs = await prisma.savedJob.findMany({
      where: { studentProfileId: profile.id }
    });
    
    res.status(200).json({ success: true, data: savedJobs.map(sj => sj.jobId) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getAppliedJobs = async (req, res) => {
  try {
    const userId = req.user.id;
    const profile = await prisma.studentProfile.findUnique({ where: { userId } });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    
    const appliedJobs = await prisma.application.findMany({
      where: { studentProfileId: profile.id }
    });
    
    res.status(200).json({ success: true, data: appliedJobs.map(aj => aj.jobId) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const VALID_TRACKER_STATUSES = [
  'SAVED',
  'APPLIED',
  'SCREENING',
  'ASSESSMENT',
  'INTERVIEW',
  'OFFER',
  'REJECTED',
];

const ensureSystemOwner = async () => {
  let owner = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
  if (!owner) owner = await prisma.user.findFirst({ where: { role: 'RECRUITER' } });
  if (!owner) owner = await prisma.user.findFirst();
  return owner;
};

const formatTrackerItemFromApp = (app) => ({
  id: app.id,
  jobId: app.jobId,
  title: app.job.title,
  company: app.job.company?.name || 'Unknown Company',
  companyLogo: app.job.company?.logoUrl || null,
  location: app.job.location || 'Remote',
  type: app.job.type || 'FULL_TIME',
  mode: app.job.mode || 'REMOTE',
  status: VALID_TRACKER_STATUSES.includes(app.status?.toUpperCase())
    ? app.status.toUpperCase()
    : 'APPLIED',
  matchScore: app.matchScore,
  notes: app.notes || '',
  appliedAt: app.appliedAt,
  updatedAt: app.updatedAt,
});

const formatTrackerItemFromSaved = (saved) => ({
  id: saved.id,
  jobId: saved.jobId,
  title: saved.job.title,
  company: saved.job.company?.name || 'Unknown Company',
  companyLogo: saved.job.company?.logoUrl || null,
  location: saved.job.location || 'Remote',
  type: saved.job.type || 'FULL_TIME',
  mode: saved.job.mode || 'REMOTE',
  status: 'SAVED',
  matchScore: null,
  notes: '',
  appliedAt: saved.savedAt,
  updatedAt: saved.savedAt,
});

export const getTrackerItems = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    const [applications, savedJobs] = await Promise.all([
      prisma.application.findMany({
        where: { studentProfileId: profile.id },
        include: { job: { include: { company: true } } },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.savedJob.findMany({
        where: { studentProfileId: profile.id },
        include: { job: { include: { company: true } } },
        orderBy: { savedAt: 'desc' },
      }),
    ]);

    const appliedJobIds = new Set(applications.map((a) => a.jobId));
    const items = [
      ...applications.map(formatTrackerItemFromApp),
      ...savedJobs.filter((s) => !appliedJobIds.has(s.jobId)).map(formatTrackerItemFromSaved),
    ];

    res.status(200).json({ success: true, data: items });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const createTrackerItem = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    const { title, company, location, type, mode, status, notes } = req.body;
    if (!title?.trim() || !company?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Job title and company name are required',
      });
    }

    const normalizedStatus = VALID_TRACKER_STATUSES.includes(status?.toUpperCase())
      ? status.toUpperCase()
      : 'APPLIED';

    const owner = await ensureSystemOwner();
    if (!owner) {
      return res.status(500).json({ success: false, message: 'System account unavailable' });
    }

    const companyName = company.trim();
    let extCompany = await prisma.company.findFirst({ where: { name: companyName } });
    if (!extCompany) {
      extCompany = await prisma.company.create({
        data: { name: companyName, description: 'External', website: '' },
      });
    }

    let extRec = await prisma.recruiterProfile.findFirst({ where: { companyId: extCompany.id } });
    if (!extRec) {
      extRec = await prisma.recruiterProfile.create({
        data: {
          userId: owner.id,
          companyId: extCompany.id,
          firstName: 'External',
          lastName: 'Recruiter',
          position: 'External',
        },
      });
    }

    const job = await prisma.job.create({
      data: {
        title: title.trim(),
        description: notes?.trim() || 'Tracked external application',
        location: location?.trim() || 'Remote',
        type: type || 'FULL_TIME',
        mode: mode || 'REMOTE',
        companyId: extCompany.id,
        recruiterId: extRec.id,
        status: 'OPEN',
      },
      include: { company: true },
    });

    if (normalizedStatus === 'SAVED') {
      const saved = await prisma.savedJob.create({
        data: { jobId: job.id, studentProfileId: profile.id },
        include: { job: { include: { company: true } } },
      });
      return res.status(201).json({ success: true, data: formatTrackerItemFromSaved(saved) });
    }

    const application = await prisma.application.create({
      data: {
        jobId: job.id,
        studentProfileId: profile.id,
        status: normalizedStatus,
        notes: notes?.trim() || null,
      },
      include: { job: { include: { company: true } } },
    });

    return res.status(201).json({ success: true, data: formatTrackerItemFromApp(application) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const updateTrackerItemStatus = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    const { jobId } = req.params;
    const { status, notes, title, company, location, type, mode } = req.body;

    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: { company: true },
    });
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    // Update optional editable job metadata if provided
    if (title || location || type || mode) {
      await prisma.job.update({
        where: { id: jobId },
        data: {
          title: title !== undefined ? title.trim() : undefined,
          location: location !== undefined ? location.trim() : undefined,
          type: type || undefined,
          mode: mode || undefined,
        },
      });
    }
    if (company?.trim() && company.trim() !== job.company?.name) {
      let targetCompany = await prisma.company.findFirst({ where: { name: company.trim() } });
      if (!targetCompany) {
        targetCompany = await prisma.company.create({
          data: { name: company.trim(), description: 'External', website: '' },
        });
      }
      await prisma.job.update({
        where: { id: jobId },
        data: { companyId: targetCompany.id },
      });
    }

    const normalizedStatus = status
      ? status.toUpperCase()
      : null;

    if (normalizedStatus && !VALID_TRACKER_STATUSES.includes(normalizedStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    if (normalizedStatus === 'SAVED') {
      await prisma.application.deleteMany({
        where: { jobId, studentProfileId: profile.id },
      });
      const saved = await prisma.savedJob.upsert({
        where: { jobId_studentProfileId: { jobId, studentProfileId: profile.id } },
        update: {},
        create: { jobId, studentProfileId: profile.id },
        include: { job: { include: { company: true } } },
      });
      return res.status(200).json({ success: true, data: formatTrackerItemFromSaved(saved) });
    }

    // Moving to any application stage removes any duplicate savedJob record
    if (normalizedStatus) {
      await prisma.savedJob.deleteMany({
        where: { jobId, studentProfileId: profile.id },
      });
    }

    const existingApp = await prisma.application.findUnique({
      where: { jobId_studentProfileId: { jobId, studentProfileId: profile.id } },
    });

    if (!existingApp && !normalizedStatus) {
      const saved = await prisma.savedJob.findUnique({
        where: { jobId_studentProfileId: { jobId, studentProfileId: profile.id } },
        include: { job: { include: { company: true } } },
      });
      if (!saved) {
        return res.status(404).json({ success: false, message: 'Tracked item not found' });
      }
      return res.status(200).json({ success: true, data: formatTrackerItemFromSaved(saved) });
    }

    const updated = await prisma.application.upsert({
      where: { jobId_studentProfileId: { jobId, studentProfileId: profile.id } },
      update: {
        ...(normalizedStatus ? { status: normalizedStatus } : {}),
        ...(notes !== undefined ? { notes: notes?.trim() || null } : {}),
      },
      create: {
        jobId,
        studentProfileId: profile.id,
        status: normalizedStatus || 'APPLIED',
        notes: notes?.trim() || null,
      },
      include: { job: { include: { company: true } } },
    });

    return res.status(200).json({ success: true, data: formatTrackerItemFromApp(updated) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const deleteTrackerItem = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    const { jobId } = req.params;
    await Promise.all([
      prisma.application.deleteMany({ where: { jobId, studentProfileId: profile.id } }),
      prisma.savedJob.deleteMany({ where: { jobId, studentProfileId: profile.id } }),
    ]);

    return res.status(200).json({ success: true, message: 'Application removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
