import Clearance from "../models/Clearance.js";
import Employee from "../models/Employee.js";

const getPublicStats = async (req, res) => {
  try {
    const [totalStaff, clearanceGroups] = await Promise.all([
      Employee.countDocuments(),
      Clearance.aggregate([
        {
          $group: {
            _id: {
              $switch: {
                branches: [
                  {
                    case: {
                      $or: [
                        { $eq: ["$overallStatus", "Completed"] },
                        { $in: ["$status", ["COMPLETED", "Completed"]] },
                      ],
                    },
                    then: "completed",
                  },
                  {
                    case: {
                      $or: [
                        { $in: ["$overallStatus", ["Rejected", "Returned"]] },
                        { $in: ["$status", ["REJECTED", "Rejected", "RETURNED", "Returned"]] },
                      ],
                    },
                    then: "closed",
                  },
                  {
                    case: {
                      $or: [
                        { $in: ["$overallStatus", ["Pending Dept Head Approval", "In Progress"]] },
                        {
                          $in: [
                            "$status",
                            [
                              "PENDING_DEPARTMENT_HEAD",
                              "DEPARTMENT_HEAD_APPROVED",
                              "IN_PROGRESS",
                              "Pending Dept Head Approval",
                              "In Progress",
                              "Approved",
                            ],
                          ],
                        },
                      ],
                    },
                    then: "pending",
                  },
                ],
                default: "other",
              },
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const counts = Object.fromEntries(clearanceGroups.map(({ _id, count }) => [_id, count]));
    const totalClearances = clearanceGroups.reduce((total, group) => total + group.count, 0);
    const completed = counts.completed || 0;

    return res.status(200).json({
      success: true,
      stats: {
        totalStaff,
        pending: counts.pending || 0,
        completed,
        efficiencyRate: totalClearances ? Math.round((completed / totalClearances) * 100) : 0,
      },
    });
  } catch (error) {
    console.error("Public statistics error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load public statistics.",
    });
  }
};

export default getPublicStats;
