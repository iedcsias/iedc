const SITE_TEAM = {
  tiers: [
    { id: "nodal", label: "Nodal Officer" },
    { id: "exec", label: "Chief Executive Officers" },
    { id: "student_leads", label: "Student Leads" },
    { id: "assistants", label: "Assistants & Officers" },
  ],
  members: [
    // ── NODAL OFFICER ──────────────────────────────────
    {
      name: "Vasil Vafeeque",
      position: "Assistant Professor, Dept of Commerce",
      role: "Nodal Officer",
      photo: "/leads_2026_27/vasil_vafeeque.png",
      tier: "nodal",
      order: 1,
    },

    // ── CHIEF EXECUTIVE OFFICERS ────────────────────────
    {
      name: "Muhammed Shamil",
      position: "Chief Executive Officer",
      role: "CEO",
      photo: "/leads_2026_27/muhammed_shamil.png",
      tier: "exec",
      order: 1,
    },
    {
      name: "Hazwa Sabjan",
      position: "Chief Executive Officer",
      role: "CEO",
      photo: "/leads_2026_27/hazwa_sabjan.png",
      tier: "exec",
      order: 2,
    },

    // ── STUDENT LEADS ───────────────────────────────────
    {
      name: "Faatimah Raneen",
      position: "CTO",
      role: "Chief Technology Officer",
      photo: "/leads_2026_27/faatimah_raneen.png",
      tier: "student_leads",
      order: 1,
    },
    {
      name: "Hashim Abdulla",
      position: "CFO",
      role: "Chief Financial Officer",
      photo: "/leads_2026_27/hashim_abdulla.png",
      tier: "student_leads",
      order: 2,
    },
    {
      name: "Ahmed Ali",
      position: "COO",
      role: "Chief Operating Officer",
      photo: "/leads_2026_27/ahmed_ali.png",
      tier: "student_leads",
      order: 3,
    },
    {
      name: "Fahmi H Murad",
      position: "CMO",
      role: "Chief Marketing Officer",
      photo: "/leads_2026_27/fahmi_h_murad.png",
      tier: "student_leads",
      order: 4,
    },
    {
      name: "Fathima Naja",
      position: "Community Lead",
      role: "Community Lead",
      photo: "/leads_2026_27/fathima_naja.png",
      tier: "student_leads",
      order: 5,
    },
    {
      name: "Theja Lakshmi",
      position: "Women Lead",
      role: "Women Lead",
      photo: "/leads_2026_27/theja_lakshmi.png",
      tier: "student_leads",
      order: 6,
    },
    {
      name: "Rabee Al Rahman",
      position: "IPR & Research Lead",
      role: "IPR & Research Lead",
      photo: "/leads_2026_27/rabee_al_rahman.png",
      tier: "student_leads",
      order: 7,
    },
    {
      name: "Sinan",
      position: "Creative Lead",
      role: "Creative Lead",
      photo: "/leads_2026_27/sinan.png",
      tier: "student_leads",
      order: 8,
    },
    {
      name: "Farshan",
      position: "Media Lead",
      role: "Media Lead",
      photo: "/leads_2026_27/farshan.png",
      tier: "student_leads",
      order: 9,
    },
    {
      name: "Shammas Ahamed",
      position: "Sourcing Officer",
      role: "Sourcing Officer",
      photo: "/leads_2026_27/shammas_ahamed.png",
      tier: "student_leads",
      order: 10,
    },

    // ── ASSISTANTS ──────────────────────────────────────
    {
      name: "Fathima Hiba",
      position: "AOO",
      role: "Assistant Operations Officer",
      photo: "/leads_2026_27/fathima_hiba.png",
      tier: "assistants",
      order: 1,
    },
    {
      name: "Hashim Ahmed",
      position: "AFO",
      role: "Assistant Financial Officer",
      photo: "/leads_2026_27/hashim_ahmed.png",
      tier: "assistants",
      order: 2,
    },
    {
      name: "Sheza PM",
      position: "ATO",
      role: "Assistant Technology Officer",
      photo: "/leads_2026_27/sheza_pm.png",
      tier: "assistants",
      order: 3,
    },
    {
      name: "Aqsa Fathima",
      position: "AMO",
      role: "Assistant Marketing Officer",
      photo: "/leads_2026_27/aqsa_fathima.png",
      tier: "assistants",
      order: 4,
    },
    {
      name: "Aishathul Huda",
      position: "AMO",
      role: "Assistant Marketing Officer",
      photo: "/leads_2026_27/aishathul_huda.png",
      tier: "assistants",
      order: 5,
    },
    {
      name: "Fathima Henna",
      position: "Creative Lead",
      role: "Asst. Creative Lead",
      photo: "/leads_2026_27/fathima_henna.png",
      tier: "assistants",
      order: 6,
    },
    {
      name: "Huda Basheer",
      position: "Women Lead",
      role: "Asst. Women Lead",
      photo: "/leads_2026_27/huda_basheer.png",
      tier: "assistants",
      order: 7,
    },
    {
      name: "Raiha Anjal",
      position: "Women Lead",
      role: "Asst. Women Lead",
      photo: "/leads_2026_27/raiha_anjal.png",
      tier: "assistants",
      order: 8,
    },
    {
      name: "Sahal Ali",
      position: "IPR & Research",
      role: "Asst. IPR & Research",
      photo: "/leads_2026_27/sahal_ali.png",
      tier: "assistants",
      order: 9,
    },
    {
      name: "Fathima Fidha",
      position: "Community Lead",
      role: "Asst. Community Lead",
      photo: "/leads_2026_27/fathima_fidha.png",
      tier: "assistants",
      order: 10,
    },
    {
      name: "Raliya Bathool",
      position: "Community Lead",
      role: "Asst. Community Lead",
      photo: "/leads_2026_27/raliya_bathool.png",
      tier: "assistants",
      order: 11,
    },
  ],
};

if (typeof window !== "undefined") {
  window.SITE_DATA = window.SITE_DATA || {};
  window.SITE_DATA["2026-27"] = window.SITE_DATA["2026-27"] || {};
  window.SITE_DATA["2026-27"].team = SITE_TEAM;
}

export default SITE_TEAM;
