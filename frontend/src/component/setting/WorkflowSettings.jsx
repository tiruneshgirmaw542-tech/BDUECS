import React, { useEffect, useState } from "react";
import axios from "axios";
import { ArrowDown, ArrowUp, GripVertical, Plus, Save, Trash2, Workflow } from "lucide-react";

const API_URL = "/api";
const defaultSteps = [
  ["deptHead", "Department Head", "Initial review and recommendation", true],
  ["library", "Library", "Library clearance", true],
  ["finance", "Finance", "Financial clearance", true],
  ["property", "Property", "Property clearance", true],
  ["ict", "ICT", "ICT clearance", true],
  ["hr", "HR", "Human resources clearance", true],
  ["sport", "Sport", "Sport clearance", true],
  ["finalApproval", "Final Approval (HR)", "Final clearance approval", true],
  ["certificate", "Certificate Generation", "Generate clearance certificate", false],
].map(([key, name, description, required]) => ({ key, name, description, required, enabled: true }));

const defaults = {
  enabled: true, requireAllDepartments: true, approvalMode: "Sequential", reminderDays: 3,
  autoEscalation: true, escalationDays: 2, rejectionReasonRequired: true,
  finalApprovalRequired: true, allowEmployeeCancel: true, deadlineDays: 3,
  description: "This workflow defines the standard employee clearance process.", steps: defaultSteps,
};

const normalizeSteps = (steps) => {
  const normalized = steps.map((step) => step.key === "finalApproval" && step.name === "Final Approval (Admin)"
    ? { ...step, name: "Final Approval (HR)" }
    : step);
  const sportIndex = normalized.findIndex((step) => step.key === "sport");
  const hrIndex = normalized.findIndex((step) => step.key === "hr");

  if (sportIndex !== -1 && hrIndex !== -1 && sportIndex !== hrIndex + 1) {
    const [sportStep] = normalized.splice(sportIndex, 1);
    const updatedHrIndex = normalized.findIndex((step) => step.key === "hr");
    normalized.splice(updatedHrIndex + 1, 0, sportStep);
  }

  return normalized;
};

const WorkflowSettings = ({ initialData, onRefresh }) => {
  const [workflow, setWorkflow] = useState(defaults);
  const [selectedStep, setSelectedStep] = useState(1);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      const steps = initialData.steps?.length ? initialData.steps : defaultSteps;
      const stepsWithSport = steps.some((step) => step.key === "sport")
        ? steps
        : [...steps, defaultSteps.find((step) => step.key === "sport")];
      setWorkflow({
        ...defaults,
        ...initialData,
        steps: normalizeSteps(stepsWithSport)
      });
    }
  }, [initialData]);

  const update = (name, value) => setWorkflow((current) => ({ ...current, [name]: value }));
  const updateStep = (name, value) => setWorkflow((current) => ({ ...current, steps: current.steps.map((step, index) => index === selectedStep - 1 ? { ...step, [name]: value } : step) }));
  const moveStep = (direction) => setWorkflow((current) => {
    const nextIndex = selectedStep - 1 + direction;
    if (nextIndex < 0 || nextIndex >= current.steps.length) return current;
    const steps = [...current.steps]; [steps[selectedStep - 1], steps[nextIndex]] = [steps[nextIndex], steps[selectedStep - 1]];
    setSelectedStep(nextIndex + 1);
    return { ...current, steps };
  });
  const addStep = () => { const number = workflow.steps.length + 1; update("steps", [...workflow.steps, { key: `custom-${Date.now()}`, name: `New Step ${number}`, description: "Configure this workflow step", required: true, enabled: true }]); setSelectedStep(number); };
  const removeStep = () => { if (workflow.steps.length <= 1) return; update("steps", workflow.steps.filter((_, index) => index !== selectedStep - 1)); setSelectedStep(Math.max(1, selectedStep - 1)); };
  const reset = () => { setWorkflow(defaults); setSelectedStep(1); setMessage({ type: "", text: "" }); };
  const save = async () => {
    setSaving(true); setMessage({ type: "", text: "" });
    try {
      const token = localStorage.getItem("token");
      await axios.put(`${API_URL}/setting/advanced-settings`, { section: "workflowSettings", values: workflow }, { headers: { Authorization: `Bearer ${token}` } });
      setMessage({ type: "success", text: "Workflow settings saved successfully!" });
      if (onRefresh) onRefresh();
    } catch (error) { setMessage({ type: "error", text: error.response?.data?.error || "Unable to save workflow settings." }); }
    finally { setSaving(false); }
  };

  const step = workflow.steps[selectedStep - 1] || workflow.steps[0];
  return <div className="space-y-5">
    {message.text && <div className={`rounded-lg border px-4 py-3 text-sm ${message.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>{message.text}</div>}
    <div className="grid gap-5 xl:grid-cols-[1fr_1.2fr_1fr]">
      <section className="rounded-lg border border-slate-200 bg-white"><SectionTitle title="Workflow Status" /><div className="p-3"><Toggle label="Enable Clearance Workflow" description="Enable or disable the clearance workflow system" checked={workflow.enabled} onChange={() => update("enabled", !workflow.enabled)} /><SectionTitle title="Workflow Steps" subtitle="Drag and drop to reorder workflow steps" /><div className="space-y-2 pt-3">{workflow.steps.map((item, index) => <button type="button" key={item.key} onClick={() => setSelectedStep(index + 1)} className={`flex w-full items-center gap-2 rounded-md border p-2 text-left ${selectedStep === index + 1 ? "border-blue-500 bg-blue-50" : "border-slate-200"}`}><GripVertical size={14} className="text-slate-400" /><span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold">{index + 1}</span><span className="min-w-0 flex-1"><strong className="block truncate text-xs text-slate-700">{item.name}</strong><small className="block truncate text-[10px] text-slate-400">{item.description}</small></span><span className={`rounded px-1.5 py-0.5 text-[10px] ${item.required ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700"}`}>{item.required ? "Required" : "Optional"}</span></button>)}</div><button type="button" onClick={addStep} className="mt-3 inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white"><Plus size={14} /> Add Step</button></div></section>
      <section className="rounded-lg border border-slate-200 bg-white"><SectionTitle title="Workflow Step Settings" subtitle="Configure the selected workflow step" /><div className="space-y-4 p-4"><Field label="Step Name" value={step?.name || ""} onChange={(event) => updateStep("name", event.target.value)} /><Field label="Description" value={step?.description || ""} onChange={(event) => updateStep("description", event.target.value)} /><Toggle label="Step is required" description="Required steps must be completed" checked={step?.required ?? true} onChange={() => updateStep("required", !step.required)} /><Toggle label="Step is enabled" description="Disabled steps are skipped" checked={step?.enabled ?? true} onChange={() => updateStep("enabled", !step.enabled)} /><div className="flex flex-wrap gap-2 border-t pt-4"><button type="button" onClick={() => moveStep(-1)} disabled={selectedStep === 1} className="inline-flex items-center gap-1 rounded border px-2 py-1.5 text-xs disabled:opacity-40"><ArrowUp size={13} /> Move Up</button><button type="button" onClick={() => moveStep(1)} disabled={selectedStep === workflow.steps.length} className="inline-flex items-center gap-1 rounded border px-2 py-1.5 text-xs disabled:opacity-40"><ArrowDown size={13} /> Move Down</button><button type="button" onClick={removeStep} className="ml-auto inline-flex items-center gap-1 rounded border border-rose-200 px-2 py-1.5 text-xs text-rose-600"><Trash2 size={13} /> Remove</button></div></div></section>
      <section className="rounded-lg border border-slate-200 bg-white"><SectionTitle title="Workflow Settings" subtitle="Configure general workflow rules and options" /><div className="p-4"><Toggle label="Require approval from all departments" description="Clearance will complete only when all required departments approve" checked={workflow.requireAllDepartments} onChange={() => update("requireAllDepartments", !workflow.requireAllDepartments)} /><Toggle label="Rejection reason required" description="Users must provide a reason when rejecting a request" checked={workflow.rejectionReasonRequired} onChange={() => update("rejectionReasonRequired", !workflow.rejectionReasonRequired)} /><Toggle label="Final approval required" description="Require final approval before completion" checked={workflow.finalApprovalRequired} onChange={() => update("finalApprovalRequired", !workflow.finalApprovalRequired)} /><Toggle label="Automatic escalation" description="Notify administrators when an approval is overdue" checked={workflow.autoEscalation} onChange={() => update("autoEscalation", !workflow.autoEscalation)} /><Toggle label="Allow employee to cancel request" description="Allow employees to cancel their clearance request" checked={workflow.allowEmployeeCancel} onChange={() => update("allowEmployeeCancel", !workflow.allowEmployeeCancel)} /><div className="grid gap-3 pt-3 sm:grid-cols-2"><Field label="Default deadline (days)" type="number" value={workflow.deadlineDays} onChange={(event) => update("deadlineDays", Number(event.target.value))} /><Field label="Escalation after (days)" type="number" value={workflow.escalationDays} onChange={(event) => update("escalationDays", Number(event.target.value))} /></div><Field label="Workflow description" value={workflow.description} onChange={(event) => update("description", event.target.value)} /></div></section>
    </div>
    <section className="rounded-lg border border-slate-200 bg-white p-4"><div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800"><Workflow size={17} className="text-blue-600" /> Workflow Preview</div><div className="flex flex-wrap items-center gap-2">{workflow.steps.filter((item) => item.enabled).map((item, index) => <React.Fragment key={item.key}><div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-center"><span className="block text-xs font-semibold text-slate-700">{item.name}</span><span className="text-[10px] text-slate-400">{item.required ? "Required" : "Optional"}</span></div>{index < workflow.steps.filter((candidate) => candidate.enabled).length - 1 && <span className="text-slate-400">-&gt;</span>}</React.Fragment>)}</div></section>
    <div className="flex justify-end gap-2"><button type="button" onClick={reset} className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm text-slate-600">Reset to Default</button><button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"><Save size={15} />{saving ? "Saving..." : "Save Workflow"}</button></div>
  </div>;
};

const SectionTitle = ({ title, subtitle }) => <div className="border-b border-slate-100 px-4 py-3"><h3 className="text-sm font-bold text-slate-800">{title}</h3>{subtitle && <p className="mt-1 text-[10px] text-slate-400">{subtitle}</p>}</div>;
const Field = ({ label, type = "text", value, onChange }) => <label className="block text-xs font-semibold text-slate-700">{label}<input type={type} value={value} onChange={onChange} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-normal outline-none focus:border-blue-500" /></label>;
const Toggle = ({ label, description, checked, onChange }) => <label className="flex items-start justify-between gap-3 border-b border-slate-100 py-3"><span><span className="block text-xs font-semibold text-slate-700">{label}</span><span className="mt-1 block text-[10px] text-slate-400">{description}</span></span><button type="button" aria-pressed={checked} onClick={onChange} className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition ${checked ? "bg-blue-600" : "bg-slate-300"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${checked ? "left-4" : "left-0.5"}`} /></button></label>;

export default WorkflowSettings;