import Notification from "../models/Notification.js";
import Clearance from "../models/Clearance.js";
import Employee from "../models/Employee.js";
import Department from "../models/Department.js";
import User from "../models/User.js";
import { isNotificationEnabled, notificationEventForApproval } from "../utils/notificationPolicy.js";

// 1. Get User Notifications
export const getUserNotifications = async (req, res) => {
  try {
    const userId = req.user._id; // Logged-in user ID from token

    const normalizedRole = String(req.user.role || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const isHROfficer = ["hrofficer", "hr"].includes(normalizedRole);
    const isDepartmentHead = ["depthead", "departmenthead", "head"].includes(normalizedRole) || normalizedRole.startsWith("depthead") || normalizedRole.startsWith("departmenthead");
    const isLibraryOfficer = ["libraryofficer", "library"].includes(normalizedRole);
    const isFinanceOfficer = ["financeofficer", "finance"].includes(normalizedRole);
    const isICTOfficer = ["ictofficer", "ict"].includes(normalizedRole);
    const isPropertyOfficer = ["propertyofficer", "property"].includes(normalizedRole);
    const isAcademicOfficer = ["academicofficer", "academic"].includes(normalizedRole);
    const isSportOfficer = ["sportofficer", "sport"].includes(normalizedRole);
    const canNotify = async (department, event) => isNotificationEnabled(department, event);
    if (isHROfficer && await canNotify("hr")) {
      const clearances = await Clearance.find({
        overallStatus: { $in: ["Pending Dept Head Approval", "In Progress"] },
      }).populate({ path: "employeeId", populate: { path: "userId", select: "name" } }).sort({ updatedAt: -1 }).limit(20);

      for (const clearance of clearances) {
        const status = clearance.approvals?.hr?.status || "Pending";
        const title = status === "Pending" ? "Clearance ready for HR review" : "Clearance activity updated";
        const message = `${clearance.employeeId?.userId?.name || "Employee"} clearance ${clearance._id} is ${status.toLowerCase()}.`;
        if (!await canNotify("hr", status === "Pending" ? "newClearanceRequest" : notificationEventForApproval(status))) continue;
        await Notification.updateOne(
          { recipient: userId, relatedClearance: clearance._id, title },
          { $setOnInsert: { recipient: userId, title, message, relatedClearance: clearance._id, link: `/hr-dashboard/clearance-verification?request=${clearance._id}` } },
          { upsert: true }
        );
      }
    } else if (isDepartmentHead && await canNotify("deptHead")) {
      const departmentHeadUser = await User.findById(userId).select("department").lean();
      let departmentId = departmentHeadUser?.department;

      if (!departmentId) {
        return; // Department Head without assigned department
      }

      const uniqueDepartmentIds = [departmentId];
      const resolvedDepartment = await Department.findById(departmentId).select("dep_name dep_code").lean();
      
      if (resolvedDepartment?.dep_code) {
        const departmentFamily = await Department.find({
          $or: [
            { dep_code: new RegExp(`^${String(resolvedDepartment.dep_code).slice(0, 3)}`, "i") },
            { dep_name: new RegExp(String(resolvedDepartment.dep_name || "").split(/\s+/)[0], "i") },
          ],
        }).select("_id").lean();
        departmentFamily.forEach((department) => uniqueDepartmentIds.push(String(department._id)));
      }

      const employees = await Employee.find({ department: { $in: uniqueDepartmentIds } }).select("_id");
      const clearances = await Clearance.find({
        $or: [
          { employeeId: { $in: employees.map((employee) => employee._id) } },
          { departmentId: { $in: uniqueDepartmentIds } },
        ],
      }).populate({ path: "employeeId", populate: { path: "userId", select: "name" } }).sort({ updatedAt: -1 }).limit(30);

      for (const clearance of clearances) {
        const employeeName = clearance.employeeId?.userId?.name || "Employee";
        const requestId = String(clearance._id);
        const deptHeadStatus = clearance.approvals?.deptHead?.status || "Pending";
        const events = [];
        if (["Pending", "Pending Dept Head Approval"].includes(deptHeadStatus)) {
          events.push({ key: "new-request", title: "New clearance request", message: `${employeeName} has submitted a new clearance request.`, kind: "warning", date: clearance.createdAt });
        }
        for (const [key, approval] of Object.entries(clearance.approvals || {})) {
          if (key === "deptHead" || !approval || approval.status === "Pending") continue;
          const departmentName = key === "hr" ? "HR" : key.charAt(0).toUpperCase() + key.slice(1);
          const rejected = approval.status === "Rejected";
          events.push({ key: `${key}-${approval.status}`, title: rejected ? "Clearance rejected" : "Clearance approved", message: `${employeeName}'s clearance has been ${rejected ? "rejected" : "approved"} by ${departmentName} Department.`, kind: rejected ? "error" : "success", date: approval.approvedAt || clearance.updatedAt });
        }
        if (!events.length) {
          events.push({ key: "activity", title: "Clearance activity updated", message: `${employeeName}'s clearance is currently ${clearance.overallStatus || clearance.status || "in progress"}.`, kind: "warning", date: clearance.updatedAt || clearance.createdAt });
        }
        for (const event of events) {
          if (!await canNotify("deptHead", event.key === "new-request" ? "newClearanceRequest" : notificationEventForApproval(event.key.endsWith("Rejected") ? "Rejected" : "Approved"))) continue;
          await Notification.updateOne(
            { recipient: userId, relatedClearance: clearance._id, title: event.title, message: event.message },
            { $setOnInsert: { recipient: userId, title: event.title, message: event.message, kind: event.kind, relatedClearance: clearance._id, link: `/dept-head/requests?id=${requestId}`, createdAt: event.date || clearance.updatedAt } },
            { upsert: true }
          );
        }
      }
    } else if (isLibraryOfficer && await canNotify("library")) {
      const clearances = await Clearance.find({}).populate({ path: "employeeId", populate: { path: "userId", select: "name" } }).sort({ updatedAt: -1 }).limit(30);
      for (const clearance of clearances) {
        const employeeName = clearance.employeeId?.userId?.name || "Employee";
        const libraryStatus = clearance.approvals?.library?.status || "Pending";
        const rejected = libraryStatus === "Rejected";
        const title = rejected ? "Rejected request" : ["Approved", "Completed"].includes(libraryStatus) ? "Request update" : "New clearance request";
        const message = rejected
          ? `Library clearance request for ${employeeName} has been rejected.`
          : ["Approved", "Completed"].includes(libraryStatus)
            ? `Library clearance request for ${employeeName} has been updated.`
            : `New library clearance request submitted by ${employeeName}.`;
          if (!await canNotify("library", notificationEventForApproval(libraryStatus))) continue;
        await Notification.updateOne(
          { recipient: userId, relatedClearance: clearance._id, title },
          { $setOnInsert: { recipient: userId, title, message, kind: rejected ? "error" : libraryStatus === "Pending" ? "warning" : "success", relatedClearance: clearance._id, link: `/library-dashboard/requests/${clearance._id}`, createdAt: clearance.updatedAt || clearance.createdAt } },
          { upsert: true }
        );
      }
    } else if (isFinanceOfficer && await canNotify("finance")) {
      const clearances = await Clearance.find({}).populate({ path: "employeeId", populate: { path: "userId", select: "name" } }).sort({ updatedAt: -1 }).limit(30);
      for (const clearance of clearances) {
        const employeeName = clearance.employeeId?.userId?.name || "Employee";
        const financeStatus = clearance.approvals?.finance?.status || "Pending";
        const rejected = financeStatus === "Rejected";
        const title = rejected ? "Clearance rejected" : ["Approved", "Completed"].includes(financeStatus) ? "Clearance approved" : "New clearance request";
        const message = rejected
          ? `Financial clearance request for ${employeeName} has been rejected.`
          : ["Approved", "Completed"].includes(financeStatus)
            ? `Financial clearance request for ${employeeName} has been approved.`
            : `New financial clearance request submitted by ${employeeName} awaiting your review.`;
          if (!await canNotify("finance", notificationEventForApproval(financeStatus))) continue;
        await Notification.updateOne(
          { recipient: userId, relatedClearance: clearance._id, title },
          { $setOnInsert: { recipient: userId, title, message, kind: rejected ? "error" : financeStatus === "Pending" ? "warning" : "success", relatedClearance: clearance._id, link: `/finance/clearance-requests?id=${clearance._id}`, createdAt: clearance.updatedAt || clearance.createdAt } },
          { upsert: true }
        );
      }
    } else if (isICTOfficer && await canNotify("ict")) {
      try {
        const clearances = await Clearance.find({})
          .populate({ path: "employeeId", populate: { path: "userId", select: "name employeeId" } })
          .populate("departmentId", "dep_name")
          .sort({ updatedAt: -1 })
          .limit(30)
          .lean();

        console.log(`[ICT Notifications] Found ${clearances.length} clearances for user ${userId}`);

        for (const clearance of clearances) {
          const employeeId = clearance.employeeId?.employeeId || "N/A";
          const employeeName = clearance.employeeId?.userId?.name || "Employee";
          const employeeLabel = `${employeeName} (ID: ${employeeId})`;
          const ictStatus = clearance.approvals?.ict?.status || "Pending";
          const rejected = ictStatus === "Rejected";
          
          let title, message, kind;
          
          if (ictStatus === "Pending") {
            title = "New ICT Clearance Request";
            message = `${employeeLabel} has submitted a clearance request requiring ICT verification.`;
            kind = "warning";
          } else if (ictStatus === "Approved") {
            title = "ICT Verification Approved";
            message = `Verification of ICT assets and account access for ${employeeLabel} is approved.`;
            kind = "info";
          } else if (ictStatus === "Completed") {
            title = "ICT Verification Completed";
            message = `${employeeLabel} has completed ICT clearance verification. All assets verified and accounts cleared.`;
            kind = "success";
          } else if (rejected) {
            title = "ICT Clearance Returned";
            message = `${employeeLabel} clearance has been returned. Reason: ${clearance.approvals?.ict?.reason || "Outstanding ICT items or account access issues"}`;
            kind = "error";
          }
          if (!await canNotify("ict", notificationEventForApproval(ictStatus))) continue;
          
          await Notification.updateOne(
            { recipient: userId, relatedClearance: clearance._id, title },
            {
              $set: { message, kind, link: `/ict-officer/all-requests?id=${clearance._id}` },
              $setOnInsert: { recipient: userId, title, relatedClearance: clearance._id, createdAt: clearance.updatedAt || clearance.createdAt },
            },
            { upsert: true }
          );
        }
      } catch (ictError) {
        console.error("[ICT Notifications] Error generating notifications:", ictError);
      }
    } else if (isPropertyOfficer && await canNotify("property")) {
      const clearances = await Clearance.find({})
        .populate({ path: "employeeId", populate: { path: "userId", select: "name employeeId" } })
        .populate("departmentId", "dep_name")
        .sort({ updatedAt: -1 })
        .limit(40)
        .lean();

      for (const clearance of clearances) {
        const employeeName = clearance.employeeId?.userId?.name || "Employee";
        const propertyStatus = clearance.approvals?.property?.status || clearance.overallStatus || "Pending";
        const rejected = propertyStatus === "Rejected";

        let title = "New property clearance request";
        let message = `${employeeName} submitted a property clearance request awaiting review.`;
        let kind = "warning";

        if (propertyStatus === "Approved") {
          title = "Property clearance approved";
          message = `${employeeName}'s property clearance has been approved.`;
          kind = "success";
        } else if (propertyStatus === "Completed") {
          title = "Property clearance completed";
          message = `${employeeName}'s property clearance is completed and ready for closure.`;
          kind = "info";
        } else if (rejected) {
          title = "Property clearance returned";
          message = `${employeeName}'s property clearance was returned. ${clearance.approvals?.property?.reason || "Please review pending property issues."}`;
          kind = "error";
        } else if (propertyStatus === "Pending") {
          title = "New property clearance request";
          message = `${employeeName} submitted a new property clearance request that needs your attention.`;
          kind = "warning";
        }
        if (!await canNotify("property", notificationEventForApproval(propertyStatus))) continue;

        await Notification.updateOne(
          { recipient: userId, relatedClearance: clearance._id, title },
          { $setOnInsert: { recipient: userId, title, message, kind, relatedClearance: clearance._id, link: `/property/requests?id=${clearance._id}`, createdAt: clearance.updatedAt || clearance.createdAt } },
          { upsert: true }
        );
      }
    } else if (isAcademicOfficer && await canNotify("academic")) {
      const clearances = await Clearance.find({})
        .populate({ path: "employeeId", populate: { path: "userId", select: "name employeeId" } })
        .sort({ updatedAt: -1 })
        .limit(30)
        .lean();

      for (const clearance of clearances) {
        const employeeName = clearance.employeeId?.userId?.name || "Employee";
        const academicStatus = clearance.approvals?.academic?.status || "Pending";
        const rejected = academicStatus === "Rejected";
        const title = rejected
          ? "Academic clearance returned"
          : ["Approved", "Completed"].includes(academicStatus)
            ? "Academic clearance approved"
            : "Academic clearance requires review";
        const message = rejected
          ? `${employeeName}'s academic clearance was returned. ${clearance.approvals?.academic?.reason || "Please review the outstanding academic requirements."}`
          : ["Approved", "Completed"].includes(academicStatus)
            ? `${employeeName}'s academic clearance has been ${academicStatus.toLowerCase()}.`
            : `${employeeName} has a clearance request awaiting academic review.`;

        if (!await canNotify("academic", notificationEventForApproval(academicStatus))) continue;

        await Notification.updateOne(
          { recipient: userId, relatedClearance: clearance._id, title },
          { $setOnInsert: { recipient: userId, title, message, kind: rejected ? "error" : academicStatus === "Pending" ? "warning" : "success", relatedClearance: clearance._id, link: `/academic-dashboard/clearance?request=${clearance._id}`, createdAt: clearance.updatedAt || clearance.createdAt } },
          { upsert: true }
        );
      }
    } else if (isSportOfficer && await canNotify("sport")) {
      const clearances = await Clearance.find({ "approvals.deptHead.status": "Approved" })
        .populate({ path: "employeeId", populate: { path: "userId", select: "name employeeId" } })
        .sort({ updatedAt: -1 })
        .limit(30)
        .lean();

      for (const clearance of clearances) {
        const employeeName = clearance.employeeId?.userId?.name || "Employee";
        const sportStatus = clearance.approvals?.sport?.status || "Pending";
        const rejected = ["Rejected", "Returned"].includes(sportStatus);
        const completed = ["Approved", "Completed"].includes(sportStatus);
        const title = rejected
          ? "Sport clearance returned"
          : completed
            ? "Sport clearance approved"
            : "Sport clearance requires review";
        const message = rejected
          ? `${employeeName}'s sport clearance was returned. ${clearance.approvals?.sport?.reason || "Please review the outstanding requirements."}`
          : completed
            ? `${employeeName}'s sport clearance has been ${sportStatus.toLowerCase()}.`
            : `${employeeName} has a clearance request awaiting sport review.`;

        if (!await canNotify("sport", notificationEventForApproval(sportStatus))) continue;
        await Notification.updateOne(
          { recipient: userId, relatedClearance: clearance._id, title },
          { $setOnInsert: { recipient: userId, title, message, kind: rejected ? "error" : completed ? "success" : "warning", relatedClearance: clearance._id, link: "/sport-dashboard/requests", createdAt: clearance.updatedAt || clearance.createdAt } },
          { upsert: true }
        );
      }
    } else if (await canNotify("employee")) {
      const employee = await Employee.findOne({ userId }).select("_id");
      if (employee) {
        const clearances = await Clearance.find({ employeeId: employee._id }).sort({ updatedAt: -1 }).limit(20);
        for (const clearance of clearances) {
          const events = [
            {
              key: "request",
              title: "Clearance Request Received",
              message: "Your clearance request was submitted successfully.",
              date: clearance.createdAt,
            },
            ...["deptHead", "ict", "finance", "library", "property", "academic", "hr"].map((key) => ({
              key,
              title: `${key === "deptHead" ? "Department Head" : key === "hr" ? "HR" : key.charAt(0).toUpperCase() + key.slice(1)} ${clearance.approvals?.[key]?.status === "Rejected" ? "Returned" : clearance.approvals?.[key]?.status || "Pending"}`,
              message: clearance.approvals?.[key]?.reason || `${key === "deptHead" ? "Department Head" : key.toUpperCase()} approval is ${clearance.approvals?.[key]?.status?.toLowerCase() || "pending"}.`,
              date: clearance.approvals?.[key]?.approvedAt || clearance.updatedAt,
            })).filter((event) => clearance.approvals?.[event.key]?.status && clearance.approvals[event.key].status !== "Pending"),
          ];

          for (const event of events) {
            if (!await canNotify("employee", event.key === "request" ? "newClearanceRequest" : notificationEventForApproval(clearance.approvals?.[event.key]?.status))) continue;
            await Notification.updateOne(
              { recipient: userId, relatedClearance: clearance._id, title: event.title },
              { $setOnInsert: { recipient: userId, title: event.title, message: event.message, relatedClearance: clearance._id, link: "/my-clearance", createdAt: event.date || clearance.updatedAt } },
              { upsert: true }
            );
          }
        }
      }
    }

    const notifications = await Notification.find({ recipient: userId })
      .populate({
        path: 'relatedClearance',
        select: 'status overallStatus employeeId departmentId reason remarks',
        populate: [
          { path: 'departmentId', select: 'dep_name' },
          { path: 'employeeId', select: 'employeeId department designation campus', populate: [{ path: 'userId', select: 'name' }, { path: 'department', select: 'dep_name' }] },
        ],
      })
      .sort({ createdAt: -1 });

    const unreadCount = await Notification.countDocuments({ recipient: userId, isRead: false });

    return res.status(200).json({
      success: true,
      unreadCount,
      notifications,
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return res.status(500).json({ success: false, error: "Server Error fetching notifications" });
  }
};

// 2. Mark Single Notification as Read
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipient: req.user._id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ success: false, error: "Notification not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification,
    });
  } catch (error) {
    console.error("Error updating notification:", error);
    return res.status(500).json({ success: false, error: "Server Error updating notification" });
  }
};

// 3. Mark All Notifications as Read for Logged-in User
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user._id;

    await Notification.updateMany({ recipient: userId, isRead: false }, { isRead: true });

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
    });
  } catch (error) {
    console.error("Error marking all read:", error);
    return res.status(500).json({ success: false, error: "Server Error marking all read" });
  }
};

// 4. Delete Notification
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findOneAndDelete({ _id: id, recipient: req.user._id });

    if (!notification) {
      return res.status(404).json({ success: false, error: "Notification not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Notification deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting notification:", error);
    return res.status(500).json({ success: false, error: "Server Error deleting notification" });
  }
};