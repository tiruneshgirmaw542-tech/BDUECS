import Setting from "../models/Setting.js";

const normalize = (value) => String(value || "").trim().toLowerCase();

export const isNotificationEnabled = async (department, event) => {
  const settings = await Setting.findOne().select("notificationSettings").lean();
  const notificationSettings = settings?.notificationSettings;

  if (!notificationSettings || notificationSettings.enabled === false) return false;
  if (department && notificationSettings.departments?.[department] === false) return false;

  const eventSettings = notificationSettings.events || {};
  const departmentEvent = department ? eventSettings[`${event}.${department}`] : undefined;
  if (departmentEvent !== undefined) return departmentEvent !== false;
  if (eventSettings[event] !== undefined) return eventSettings[event] !== false;
  return true;
};

export const notificationEventForApproval = (status) => {
  const normalizedStatus = normalize(status);
  if (normalizedStatus === "returned") return "clearanceReturned";
  if (normalizedStatus === "rejected") return "clearanceRejected";
  if (normalizedStatus === "completed") return "clearanceCompleted";
  if (normalizedStatus === "approved") return "clearanceApproved";
  return "newClearanceRequest";
};