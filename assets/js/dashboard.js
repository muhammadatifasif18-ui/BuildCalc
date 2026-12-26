// BuildCalc dashboard: local project drafts. No database or backend required.
const STORAGE_KEY = "buildcalc.projects.v1";
const $ = id => document.getElementById(id);
let projects = [];
let editingId = null;
let toastTimer;
try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(saved)) projects = saved.filter(p => p && typeof p.name === "string" && typeof p.id === "string");
} catch (error) {
    console.warn("Could not read project drafts:", error);
}
function persist(next) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); projects = next; return true; }
    catch (error) { return false; }
}
function notify(message) {
    $("toast").textContent = message;
    $("toast").hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $("toast").hidden = true; }, 3500);
}
function setSidebar(open) {
    $("sidebar").classList.toggle("open", open);
    $("sidebarToggle").setAttribute("aria-expanded", String(open));
    $("sidebarToggle").setAttribute("aria-label", open ? "Close sidebar" : "Open sidebar");
    $("overlay").hidden = !open;
}
$("sidebarToggle").addEventListener("click", () => setSidebar(!$("sidebar").classList.contains("open")));
$("overlay").addEventListener("click", () => setSidebar(false));
window.addEventListener("keydown", e => { if (e.key === "Escape") setSidebar(false); });
window.matchMedia("(max-width: 800px)").addEventListener("change", () => setSidebar(false));
function setView() {
    const view = location.hash === "#projects" ? "projects" : "overview";
    $("overviewView").hidden = view !== "overview";
    $("projectsView").hidden = view !== "projects";
    $("crumb").textContent = view === "overview" ? "Overview" : "My Projects";
    document.querySelectorAll("[data-view]").forEach(link => {
        link.classList.toggle("selected", link.dataset.view === view);
        if (link.dataset.view === view) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    });
    setSidebar(false);
    render();
}
window.addEventListener("hashchange", setView);
$("today").textContent = new Intl.DateTimeFormat("en-PK", {weekday:"long", day:"numeric",month:"long",year:"numeric"}).format(new Date());
const dialog = $("projectDialog");
function openProject(project = null) {
    editingId = project ? project.id : null;
    $("dialogTitle").textContent = project ? "Edit project" : "New project";
    $("projectName").value = project ? project.name : "";
    $("projectType").value = project ? project.type : "Residential building";
    $("projectLocation").value = project ? project.location || "" : "";
    $("formError").textContent = "";
    dialog.showModal();
    $("projectName").focus();
}
document.querySelectorAll("[data-new]").forEach(btn => btn.addEventListener("click", () => openProject()));
$("cancelDialog").addEventListener("click", () => dialog.close());
$("closeDialog").addEventListener("click", () => dialog.close());
$("projectForm").addEventListener("submit", event => {
    event.preventDefault();
    const name = $("projectName").value.trim();
    if (!name) { $("formError").textContent = "Enter a project name."; return; }
    const old = projects.find(p => p.id === editingId);
    const record = {
        ...old,
        id: editingId || (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2)),
        name, type: $("projectType").value, location: $("projectLocation").value.trim(),
        createdAt: old ? old.createdAt : new Date().toISOString(), updatedAt: new Date().toISOString(),
        status: old?.status || "Draft"
    };
    const next = [record, ...projects.filter(p => p.id !== record.id)];
    if (!persist(next)) { $("formError").textContent = "Could not save. Check that browser storage is enabled."; return; }
    dialog.close(); render(); notify(old ? "Project updated." : "Project draft saved.");
});
function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}
function emptyState(container, filtered) {
    const box = element("div", "empty");
    box.append(element("div","empty-icon","▤"));
    box.append(element("strong", "", filtered ? "No matching projects" : "No projects yet"));
    box.append(element("p","", filtered ? "Try a different search." : "Create your first construction project to get started."));
    if (!filtered) { const b = element("button","btn outline","＋ New project"); b.type = "button"; b.addEventListener("click", () => openProject()); box.append(b); }
    container.append(box);
}
function drawList(container, items, filtered = false) {
    container.replaceChildren();
    if (!items.length) { emptyState(container, filtered); return; }
    items.forEach(project => {
        const row = element("article","project-row");
        const info = element("div","project-info");
        info.append(element("strong","",project.name));
        const date = new Date(project.createdAt);
        const dateLabel = Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-PK");
        info.append(element("p","project-meta",[project.type,project.location,dateLabel].filter(Boolean).join(" · ")));
        const actions = element("div","project-actions");
        actions.append(element("span","draft-tag",project.status==="Estimated"?"Estimated":"Draft"));
        const open = element("a","small-btn",project.estimate?"View estimate":"Calculate"); open.href=(project.estimate&&!project.estimate.kind?"room-calculator.html":"calculator.html")+"?project="+encodeURIComponent(project.id); actions.append(open);
        const edit = element("button","small-btn","Edit"); edit.type = "button"; edit.setAttribute("aria-label","Edit "+project.name); edit.addEventListener("click",() => openProject(project));
        const remove = element("button","small-btn delete","Delete"); remove.type = "button"; remove.setAttribute("aria-label","Delete "+project.name); remove.addEventListener("click",() => {
            if (!confirm('Delete project "' + project.name + '"?')) return;
            if (persist(projects.filter(p => p.id !== project.id))) { render(); notify("Project deleted."); }
            else notify("Could not delete project. Check browser storage.");
        });
        actions.append(edit,remove); row.append(info,actions); container.append(row);
    });
}
function render() {
    $("totalCount").textContent = projects.length;
    const estimated=projects.filter(p=>p.status==="Estimated");
    $("draftCount").textContent=projects.length-estimated.length;
    $("estimateCount").textContent=estimated.length;
    const priced=estimated.filter(p=>Number.isFinite(p.estimate?.cost?.total));
    $("estimatedCost").textContent=priced.length?"Rs. "+priced.reduce((sum,p)=>sum+p.estimate.cost.total,0).toLocaleString("en-PK",{maximumFractionDigits:2}):"—";
    $("costCaption").textContent=priced.length+" of "+estimated.length+" estimates priced";
    drawList($("recentList"),projects.slice(0,4));
    const term = $("projectSearch").value.trim().toLowerCase();
    const matches = projects.filter(p => [p.name,p.type,p.location].filter(Boolean).join(" ").toLowerCase().includes(term));
    drawList($("projectList"),matches,Boolean(term));
}
$("projectSearch").addEventListener("input",render);
setView();
if (new URLSearchParams(location.search).get("new") === "1") {
    history.replaceState(null,"",location.pathname+location.hash);
    openProject();
}
