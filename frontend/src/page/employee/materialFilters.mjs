const departments = ['All', 'Sport', 'Property', 'ICT', 'Library', 'Finance', 'Academic'];

export const normalizeDepartmentSelection = (value) => {
  if (value === null || value === undefined) return 'All';

  const normalized = String(value).trim();
  if (!normalized) return 'All';

  const lowerValue = normalized.toLowerCase();
  if (lowerValue === 'all' || lowerValue === 'all departments') return 'All';

  const departmentMap = {
    'computer science': 'Computer Science',
    'academic department': 'Academic',
    academic: 'Academic',
    'information and communication technology': 'ICT',
    ict: 'ICT',
    library: 'Library',
    finance: 'Finance',
    property: 'Property',
    sport: 'Sport',
  };

  if (departmentMap[lowerValue]) return departmentMap[lowerValue];

  return departments.find((department) => department.toLowerCase() === lowerValue) || normalized;
};

export const getDepartmentName = (value) => {
  if (!value) return '';

  if (typeof value === 'string') return value;

  if (typeof value === 'object') {
    return value.dep_name || value.name || value.departmentName || value.department || '';
  }

  return String(value);
};

export const matchesDepartmentFilter = (item, selectedDepartment) => {
  const activeDepartment = normalizeDepartmentSelection(selectedDepartment);
  if (!activeDepartment || activeDepartment === 'All') return true;

  const itemDepartment = normalizeDepartmentSelection(getDepartmentName(item?.department));
  return itemDepartment === activeDepartment;
};

export const getSafeDepartmentSelection = (value, options = departments) => {
  const normalized = normalizeDepartmentSelection(value);
  return options.includes(normalized) ? normalized : 'All';
};

export { departments };
