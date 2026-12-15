const normalizeRole = (role) => String(role || '').trim().toLowerCase().replace(/[\s_-]+/g, '');

const roleAliases = {
  admin: 'admin',
  employee: 'employee',
  ict: 'ict_officer',
  ictofficer: 'ict_officer',
  ict_officer: 'ict_officer',
  'ict-officer': 'ict_officer',
  hr: 'hr_officer',
  hrofficer: 'hr_officer',
  hr_officer: 'hr_officer',
  finance: 'finance_officer',
  financeofficer: 'finance_officer',
  finance_officer: 'finance_officer',
  property: 'property_officer',
  propertyofficer: 'property_officer',
  property_officer: 'property_officer',
  academic: 'academic_officer',
  academicofficer: 'academic_officer',
  academic_officer: 'academic_officer',
  sport: 'sport_officer',
  sportofficer: 'sport_officer',
  sport_officer: 'sport_officer',
  researchcommunityengagementofficer: 'research_community_engagement_officer',
  research_community_engagement_officer: 'research_community_engagement_officer',
  'research-and-community-engagement-directorate': 'research_community_engagement_officer',
  library: 'library_officer',
  libraryofficer: 'library_officer',
  library_officer: 'library_officer',
  depthead: 'dept_head',
  departmenthead: 'dept_head',
  dept_head: 'dept_head',
  department_head: 'dept_head',
};

export const verifyRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const userRole = roleAliases[normalizeRole(req.user.role)] || normalizeRole(req.user.role);
    const allowed = new Set(
      allowedRoles.map((role) => roleAliases[normalizeRole(role)] || normalizeRole(role))
    );

    if (!allowed.has(userRole)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to perform this action.' });
    }
    next();
  };
};