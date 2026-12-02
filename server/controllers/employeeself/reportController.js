import Clearance from '../../models/Clearance.js';
import Employee from '../../models/Employee.js';

export const getEmployeePersonalReport = async (req, res) => {
  try {
    const employee = await Employee.findOne({ userId: req.user.id });
    if (!employee) return res.status(404).json({ success: false, message: 'ሰራተኛው አልተገኘም' });

    const myRequests = await Clearance.find({ employeeId: employee._id });

    const total = myRequests.length;
    const completed = myRequests.filter(r => r.status === 'Completed').length;
    const inProgress = myRequests.filter(r => r.status === 'In-Progress').length;
    const rejected = myRequests.filter(r => r.status === 'Rejected').length;

    res.status(200).json({
      success: true,
      stats: { total, completed, inProgress, rejected },
      requests: myRequests
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};