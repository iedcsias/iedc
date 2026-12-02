'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeCanvas } from 'qrcode.react';
import { 
  supabaseClient, 
  defaultMembersData, 
  defaultAvatar, 
  getRoleAcronym,
  getRoleFullTitle,
  getDepartmentName,
  sortMembersByIdNumber,
  fetchSiteContent,
  saveSiteContent
} from '@/lib/db';
import ANNOUNCEMENTS from '@/data/announcements';
import DEFAULT_ACTIVITIES from '@/data/activities';
import DEFAULT_GALLERY_PHOTOS, { DEFAULT_GALLERY_CONFIG } from '@/data/gallery';
import { MemberCard } from '@/app/leads/page';
import ImageCropModal from '@/components/ImageCropModal';

const ACT_MAX_TITLE = 36;
const ACT_MAX_BLURB = 190;
const ACT_MAX_TAG = 22;
const ACT_MAX_COMPANY = 28;

export default function AdminPage() {
  const router = useRouter();
  
  // Authentication states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');

  // Verify server-side HttpOnly session cookie on mount
  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/auth')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.authenticated) {
          setIsAuthenticated(true);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setIsAuthenticated(true);
        setPasswordInput('');
        setLoginError('');
      } else {
        setLoginError(data?.error || 'Incorrect password. Please try again.');
      }
    } catch {
      setLoginError('Unable to verify password. Please try again.');
    }
  };

  const [activeTab, setActiveTab] = useState('list'); // list, form, events
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Upcoming Events management states
  const [eventsList, setEventsList] = useState([]);
  const [editingEventIndex, setEditingEventIndex] = useState(null);
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDate, setEvtDate] = useState('');
  const [evtTime, setEvtTime] = useState('');
  const [evtVenue, setEvtVenue] = useState('');
  const [evtDeadline, setEvtDeadline] = useState('');
  const [evtRegUrl, setEvtRegUrl] = useState('');
  const [evtDesc, setEvtDesc] = useState('');
  const [evtPoster, setEvtPoster] = useState('');
  const [evtActive, setEvtActive] = useState(true);
  const evtPosterInputRef = useRef(null);

  // Hero News Ticker management states
  const [newsList, setNewsList] = useState([]);
  const [editingNewsIndex, setEditingNewsIndex] = useState(null);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsActive, setNewsActive] = useState(true);

  // Activities Cards management states
  const [activitiesList, setActivitiesList] = useState([]);
  const [editingActivityIndex, setEditingActivityIndex] = useState(null);
  const [actTitle, setActTitle] = useState('');
  const [actTag, setActTag] = useState('');
  const [actCompany, setActCompany] = useState('');
  const [actBlurb, setActBlurb] = useState('');
  const [actImage, setActImage] = useState('');
  const [actUrl, setActUrl] = useState('');
  const [actBgColor, setActBgColor] = useState('#ffffff');
  const [actTextColor, setActTextColor] = useState('#000000');
  const [actActive, setActActive] = useState(true);
  const [cropModalSrc, setCropModalSrc] = useState('');
  const actImgInputRef = useRef(null);

  // Gallery Photos & Customization states
  const [galleryList, setGalleryList] = useState([]);
  const [editingGalleryIndex, setEditingGalleryIndex] = useState(null);
  const [galSrc, setGalSrc] = useState('');
  const [galAlt, setGalAlt] = useState('');
  const [galActive, setGalActive] = useState(true);
  const galImgInputRef = useRef(null);
  const [galTitle, setGalTitle] = useState(DEFAULT_GALLERY_CONFIG.title);
  const [galSubtitle, setGalSubtitle] = useState(DEFAULT_GALLERY_CONFIG.subtitle);
  const [galBrowseLabel, setGalBrowseLabel] = useState(DEFAULT_GALLERY_CONFIG.browseLabel);
  const [galBrowseUrl, setGalBrowseUrl] = useState(DEFAULT_GALLERY_CONFIG.browseUrl);
  
  // Active QR member preview modal state
  const [activeQrMember, setActiveQrMember] = useState(null);
  
  // Toast notifications state
  const [toast, setToast] = useState({ show: false, message: '', isError: false });
  const showToast = (message, isError = false) => {
    setToast({ show: true, message, isError });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 3500);
  };

  // Form states
  const [formOriginalId, setFormOriginalId] = useState('');
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formDept, setFormDept] = useState('');
  const [formSidebarRole, setFormSidebarRole] = useState('');
  const [formTier, setFormTier] = useState('leadership');
  const [formJoined, setFormJoined] = useState('');
  const [formStatus, setFormStatus] = useState('active');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formAcronym, setFormAcronym] = useState('');
  const [formLinkedin, setFormLinkedin] = useState('');
  const [formGithub, setFormGithub] = useState('');
  const [formSkills, setFormSkills] = useState('');
  const [formBio, setFormBio] = useState('');
  const [formPhotoUrl, setFormPhotoUrl] = useState('');
  const [uploadedBase64, setUploadedBase64] = useState('');

  // Drop zone states
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  // Load database
  useEffect(() => {
    function loadFallback() {
      const stored = localStorage.getItem('iedc_directory_data_v2');
      if (stored) {
        try {
          setMembers(JSON.parse(stored));
        } catch (err) {
          setMembers(defaultMembersData);
        }
      } else {
        setMembers(defaultMembersData);
        localStorage.setItem('iedc_directory_data_v2', JSON.stringify(defaultMembersData));
      }
    }

    async function loadData() {
      loadFallback();
      setLoading(false);

      try {
        const { data, error } = await supabaseClient.from('members').select('*');
        if (error) throw error;

        if (data && data.length > 0) {
          const mapped = data.map(item => {
            const member = { ...item, sidebarRole: item.sidebar_role };
            delete member.sidebar_role;
            return member;
          });
          setMembers(mapped);
          localStorage.setItem('iedc_directory_data_v2', JSON.stringify(mapped));
        }
      } catch (e) {
        console.warn("Supabase is unreachable (offline mode). Operating on local storage database.");
      }
    }

    loadData();

    // Load Upcoming Events
    function loadEvents() {
      const defaultEvts = (ANNOUNCEMENTS || []).map((a, i) => ({
        id: a.id || `evt-${i + 1}`,
        ...a,
      }));
      const storedEvts = localStorage.getItem('iedc_upcoming_events_v1');
      if (storedEvts) {
        try {
          setEventsList(JSON.parse(storedEvts));
        } catch {
          setEventsList(defaultEvts);
        }
      } else {
        setEventsList(defaultEvts);
        localStorage.setItem('iedc_upcoming_events_v1', JSON.stringify(defaultEvts));
      }
    }
    loadEvents();

    // Load Hero News Ticker items
    const defaultNews = (ANNOUNCEMENTS || []).map((a, i) => ({
      id: `news-${i + 1}`,
      title: a.title,
      active: a.active !== false,
    }));
    const storedNews = localStorage.getItem('iedc_hero_news_v1');
    if (storedNews) {
      try {
        setNewsList(JSON.parse(storedNews));
      } catch {
        setNewsList(defaultNews);
      }
    } else {
      setNewsList(defaultNews);
      localStorage.setItem('iedc_hero_news_v1', JSON.stringify(defaultNews));
    }

    // Load Activities Cards
    const storedActivities = localStorage.getItem('iedc_activities_v1');
    if (storedActivities) {
      try {
        setActivitiesList(JSON.parse(storedActivities));
      } catch {
        setActivitiesList(DEFAULT_ACTIVITIES);
      }
    } else {
      setActivitiesList(DEFAULT_ACTIVITIES);
      localStorage.setItem('iedc_activities_v1', JSON.stringify(DEFAULT_ACTIVITIES));
    }

    // Load Gallery Photos & Config
    const storedGallery = localStorage.getItem('iedc_gallery_photos_v1');
    if (storedGallery) {
      try {
        setGalleryList(JSON.parse(storedGallery));
      } catch {
        setGalleryList(DEFAULT_GALLERY_PHOTOS);
      }
    } else {
      setGalleryList(DEFAULT_GALLERY_PHOTOS);
      localStorage.setItem('iedc_gallery_photos_v1', JSON.stringify(DEFAULT_GALLERY_PHOTOS));
    }

    const storedGalConfig = localStorage.getItem('iedc_gallery_config_v1');
    if (storedGalConfig) {
      try {
        const parsedCfg = JSON.parse(storedGalConfig);
        setGalTitle(parsedCfg.title ?? DEFAULT_GALLERY_CONFIG.title);
        setGalSubtitle(parsedCfg.subtitle ?? DEFAULT_GALLERY_CONFIG.subtitle);
        setGalBrowseLabel(parsedCfg.browseLabel ?? DEFAULT_GALLERY_CONFIG.browseLabel);
        setGalBrowseUrl(parsedCfg.browseUrl ?? DEFAULT_GALLERY_CONFIG.browseUrl);
      } catch {
        // Keep defaults
      }
    }

    // Hydrate all sections from Supabase so production & all devices stay in sync
    async function loadRemoteSiteContent() {
      const [remoteEvents, remoteNews, remoteActivities, remoteGallery, remoteGalConfig] =
        await Promise.all([
          fetchSiteContent('upcoming_events'),
          fetchSiteContent('hero_news'),
          fetchSiteContent('activities'),
          fetchSiteContent('gallery_photos'),
          fetchSiteContent('gallery_config'),
        ]);

      if (Array.isArray(remoteEvents)) {
        setEventsList(remoteEvents);
        localStorage.setItem('iedc_upcoming_events_v1', JSON.stringify(remoteEvents));
      } else {
        try {
          const localEvts = JSON.parse(localStorage.getItem('iedc_upcoming_events_v1') || 'null');
          if (Array.isArray(localEvts) && localEvts.length > 0) saveSiteContent('upcoming_events', localEvts);
        } catch {}
      }
      if (Array.isArray(remoteNews)) {
        setNewsList(remoteNews);
        localStorage.setItem('iedc_hero_news_v1', JSON.stringify(remoteNews));
      } else {
        try {
          const localNews = JSON.parse(localStorage.getItem('iedc_hero_news_v1') || 'null');
          if (Array.isArray(localNews) && localNews.length > 0) saveSiteContent('hero_news', localNews);
        } catch {}
      }
      if (Array.isArray(remoteActivities)) {
        setActivitiesList(remoteActivities);
        localStorage.setItem('iedc_activities_v1', JSON.stringify(remoteActivities));
      } else {
        try {
          const localActs = JSON.parse(localStorage.getItem('iedc_activities_v1') || 'null');
          if (Array.isArray(localActs) && localActs.length > 0) saveSiteContent('activities', localActs);
        } catch {}
      }
      if (Array.isArray(remoteGallery)) {
        setGalleryList(remoteGallery);
        localStorage.setItem('iedc_gallery_photos_v1', JSON.stringify(remoteGallery));
      } else {
        try {
          const localGal = JSON.parse(localStorage.getItem('iedc_gallery_photos_v1') || 'null');
          if (Array.isArray(localGal) && localGal.length > 0) saveSiteContent('gallery_photos', localGal);
        } catch {}
      }
      if (remoteGalConfig && typeof remoteGalConfig === 'object') {
        setGalTitle(remoteGalConfig.title ?? DEFAULT_GALLERY_CONFIG.title);
        setGalSubtitle(remoteGalConfig.subtitle ?? DEFAULT_GALLERY_CONFIG.subtitle);
        setGalBrowseLabel(remoteGalConfig.browseLabel ?? DEFAULT_GALLERY_CONFIG.browseLabel);
        setGalBrowseUrl(remoteGalConfig.browseUrl ?? DEFAULT_GALLERY_CONFIG.browseUrl);
        localStorage.setItem('iedc_gallery_config_v1', JSON.stringify(remoteGalConfig));
      } else {
        try {
          const localCfg = JSON.parse(localStorage.getItem('iedc_gallery_config_v1') || 'null');
          if (localCfg && typeof localCfg === 'object') saveSiteContent('gallery_config', localCfg);
        } catch {}
      }
    }
    loadRemoteSiteContent();
  }, []);

  const saveDatabaseToStorage = (updatedMembers) => {
    setMembers(updatedMembers);
    localStorage.setItem('iedc_directory_data_v2', JSON.stringify(updatedMembers));
  };

  // Toggle active/inactive status
  const handleToggleStatus = async (id, e) => {
    e.stopPropagation();
    const updated = members.map(m => {
      if (m.id === id) {
        const newStatus = m.status === 'active' ? 'inactive' : 'active';
        
        supabaseClient.from('members').update({ status: newStatus }).eq('id', id).then(({ error }) => {
          if (error) {
            console.error("Failed to update status in Supabase:", error);
            showToast("Failed to update status in cloud: " + error.message, true);
          } else {
            showToast(`Status of ${m.name} updated to ${newStatus}.`);
          }
        });

        return { ...m, status: newStatus };
      }
      return m;
    });
    saveDatabaseToStorage(updated);
  };

  // Edit member initialization
  const handleEditMember = (id) => {
    const member = members.find(m => m.id === id);
    if (!member) return;

    setFormOriginalId(member.id);
    setFormId(member.id);
    setFormName(member.name);
    setFormRole(member.role);
    setFormDept(member.dept || '');
    setFormSidebarRole(member.sidebarRole || '');
    setFormTier(member.tier);
    setFormJoined(member.joined);
    setFormStatus(member.status || 'active');
    setFormEmail(member.email || '');
    setFormPhone(member.phone || '');
    setFormAcronym(member.acronym || '');
    setFormLinkedin(member.linkedin || '');
    setFormGithub(member.github || '');
    setFormSkills(member.skills ? member.skills.join(', ') : '');
    setFormBio(member.bio || '');

    const isBase64 = member.avatar && member.avatar.startsWith('data:image/');
    if (isBase64) {
      setUploadedBase64(member.avatar);
      setFormPhotoUrl('');
    } else {
      setUploadedBase64('');
      setFormPhotoUrl(member.avatar || '');
    }

    setActiveTab('form');
  };

  // Delete member
  const handleDeleteMember = async (id) => {
    const member = members.find(m => m.id === id);
    if (!member) return;

    const confirmDelete = confirm(`Are you absolutely sure you want to delete ${member.name}'s ID card?`);
    if (confirmDelete) {
      let deletedLocallyOnly = false;
      try {
        const { error } = await supabaseClient.from('members').delete().eq('id', id);
        if (error) throw error;
      } catch (err) {
        console.warn("Supabase is unreachable. Deleting member from local storage database instead:", err);
        deletedLocallyOnly = true;
      }

      const updated = members.filter(m => m.id !== id);
      saveDatabaseToStorage(updated);
      
      if (deletedLocallyOnly) {
        showToast(`${member.name}'s card deleted (locally only).`);
      } else {
        showToast(`${member.name}'s card deleted successfully.`);
      }
    }
  };

  // Auto generate unique ID
  const handleAutoGenerateId = () => {
    let prefix = 'clb-';
    if (formTier === 'leadership') {
      prefix = 'iedc-exe-';
    }

    let maxNum = 0;
    members.forEach(member => {
      if (member.id.toLowerCase().startsWith(prefix)) {
        const numberPart = member.id.slice(prefix.length);
        const val = parseInt(numberPart, 10);
        if (!isNaN(val) && val > maxNum) {
          maxNum = val;
        }
      }
    });

    const nextNum = maxNum + 1;
    const paddedNum = prefix === 'iedc-exe-'
      ? String(nextNum).padStart(4, '0')
      : String(nextNum).padStart(3, '0');

    setFormId(prefix + paddedNum);
  };

  // Drag and drop zone file processing
  const processPhotoFile = (file) => {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file!', true);
      return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        const maxDim = 320;
        if (width > height) {
          if (width > maxDim) {
            height = Math.round(height * maxDim / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round(width * maxDim / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.75);
        setUploadedBase64(compressedBase64);
        setFormPhotoUrl('');
        showToast('Image uploaded and optimized successfully.');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processPhotoFile(files[0]);
    }
  };

  // Reset/Cancel Form
  const handleCancelForm = () => {
    setFormOriginalId('');
    setFormId('');
    setFormName('');
    setFormRole('');
    setFormDept('');
    setFormSidebarRole('');
    setFormTier('leadership');
    setFormJoined('');
    setFormStatus('active');
    setFormEmail('');
    setFormPhone('');
    setFormAcronym('');
    setFormLinkedin('');
    setFormGithub('');
    setFormSkills('');
    setFormBio('');
    setFormPhotoUrl('');
    setUploadedBase64('');
    setActiveTab('list');
  };

  // Submit/Save Form
  const handleSaveMember = async (e) => {
    e.preventDefault();

    const id = formId.trim();
    const name = formName.trim();
    const role = formRole.trim();
    const acronym = formAcronym.trim();
    const phone = formPhone.trim();
    const dept = formDept.trim();
    const sidebarRole = formSidebarRole.trim();
    const tier = formTier;
    const joined = formJoined.trim();
    const status = formStatus;
    const email = formEmail.trim();
    const linkedin = formLinkedin.trim();
    const github = formGithub.trim();
    const bio = formBio.trim();
    const photoUrl = formPhotoUrl.trim();

    const idConflict = members.some(m => m.id.toLowerCase() === id.toLowerCase() && m.id !== formOriginalId);
    if (idConflict) {
      showToast(`Error: The ID "${id}" is already in use by another member!`, true);
      return;
    }

    const skills = formSkills ? formSkills.split(',').map(s => s.trim()).filter(s => s.length > 0) : [];
    
    let avatar = defaultAvatar;
    if (uploadedBase64) {
      avatar = uploadedBase64;
    } else if (photoUrl) {
      avatar = photoUrl;
    }

    const memberObj = {
      id, name, role, acronym, phone, dept, sidebarRole, tier, email, linkedin, github, avatar, joined, bio, skills, status
    };

    let savedLocallyOnly = false;
    try {
      if (formOriginalId && formOriginalId !== id) {
        await supabaseClient.from('members').delete().eq('id', formOriginalId);
      }

      const dbRow = { ...memberObj, sidebar_role: memberObj.sidebarRole };
      delete dbRow.sidebarRole;

      const { error } = await supabaseClient.from('members').upsert([dbRow]);
      if (error) throw error;
    } catch (err) {
      console.warn("Supabase is unreachable. Saving member to local storage database instead:", err);
      savedLocallyOnly = true;
    }

    let updated;
    if (formOriginalId) {
      updated = members.map(m => m.id === formOriginalId ? memberObj : m);
      if (formOriginalId !== id) {
        updated = members.filter(m => m.id !== formOriginalId);
        updated.push(memberObj);
      }
    } else {
      updated = [...members, memberObj];
    }

    saveDatabaseToStorage(updated);
    
    if (savedLocallyOnly) {
      showToast(formOriginalId 
        ? `Updated card details for ${name} (saved locally only).` 
        : `Created new ID card for ${name} (saved locally only).`
      );
    } else {
      showToast(formOriginalId 
        ? `Successfully updated card details for ${name}.` 
        : `Successfully created new ID card for ${name}!`
      );
    }
    handleCancelForm();
  };

  const handleDownloadQr = () => {
    if (!activeQrMember) return;
    const container = document.getElementById('admin-qr-canvas-container');
    const sourceCanvas = container ? container.querySelector('canvas') : null;
    if (sourceCanvas) {
      // Create high-res download canvas with rounded white background
      const downloadCanvas = document.createElement('canvas');
      const targetSize = 600;
      const margin = 50; // Generous quiet zone keeping finder markers safe from rounded edges
      const cornerRadius = 48; // Sleek modern rounded corner radius

      downloadCanvas.width = targetSize;
      downloadCanvas.height = targetSize;
      const ctx = downloadCanvas.getContext('2d');
      if (ctx) {
        // 1. Transparent base canvas
        ctx.clearRect(0, 0, targetSize, targetSize);

        // 2. Draw smooth rounded white background
        ctx.fillStyle = '#ffffff';
        if (typeof ctx.roundRect === 'function') {
          ctx.beginPath();
          ctx.roundRect(0, 0, targetSize, targetSize, cornerRadius);
          ctx.fill();
        } else {
          const r = cornerRadius;
          ctx.beginPath();
          ctx.moveTo(r, 0);
          ctx.lineTo(targetSize - r, 0);
          ctx.quadraticCurveTo(targetSize, 0, targetSize, r);
          ctx.lineTo(targetSize, targetSize - r);
          ctx.quadraticCurveTo(targetSize, targetSize, targetSize - r, targetSize);
          ctx.lineTo(r, targetSize);
          ctx.quadraticCurveTo(0, targetSize, 0, targetSize - r);
          ctx.lineTo(0, r);
          ctx.quadraticCurveTo(0, 0, r, 0);
          ctx.closePath();
          ctx.fill();
        }
        
        // 3. Render QR code centered with crisp pixelated sharpness
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sourceCanvas, margin, margin, targetSize - (margin * 2), targetSize - (margin * 2));
        
        const url = downloadCanvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = url;
        link.download = `qr_${activeQrMember.name.toLowerCase().replace(/\s+/g, '_')}_${activeQrMember.id}.png`;
        link.click();
        showToast(`Rounded QR Code downloaded for ${activeQrMember.name}.`);
        return;
      }
    }
    showToast("Error generating download link.", true);
  };

  // Live Card Preview member model builder
  const dummyMember = {
    id: formId.trim() || 'iedc-exe-0001',
    name: formName.trim() || 'Fahmi H Murad',
    role: formRole.trim() || 'Chief Marketing Officer',
    acronym: formAcronym.trim() || 'CMO',
    dept: formDept.trim() || 'Executive Board',
    sidebarRole: formSidebarRole.trim() || '',
    tier: formTier,
    joined: formJoined.trim() || 'May 2024',
    phone: formPhone.trim() || '7025161262',
    email: formEmail.trim() || 'fhmurado10@gmail.com',
    linkedin: formLinkedin.trim() || '',
    github: formGithub.trim() || '',
    avatar: uploadedBase64 || formPhotoUrl || '/fahmi_murad.jpg',
    skills: formSkills ? formSkills.split(',').map(s => s.trim()).filter(s => s.length > 0) : [],
    status: 'active'
  };

  // Upcoming Events CRUD handlers
  const resetEventForm = () => {
    setEditingEventIndex(null);
    setEvtTitle('');
    setEvtDate('');
    setEvtTime('');
    setEvtVenue('');
    setEvtDeadline('');
    setEvtRegUrl('');
    setEvtDesc('');
    setEvtPoster('');
    setEvtActive(true);
  };

  const syncToSupabase = async (key, value) => {
    const res = await saveSiteContent(key, value);
    if (!res.ok) {
      showToast(`Saved locally, but Supabase sync failed (${res.error}). Run supabase_setup.sql in Supabase.`, true);
    }
  };

  const persistEvents = async (updated) => {
    setEventsList(updated);
    localStorage.setItem('iedc_upcoming_events_v1', JSON.stringify(updated));
    window.dispatchEvent(new Event('iedc_events_updated'));
    await syncToSupabase('upcoming_events', updated);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!evtTitle.trim() || !evtDate.trim()) {
      showToast('Event Title and Date are required.', true);
      return;
    }

    const existing = editingEventIndex !== null ? eventsList[editingEventIndex] : null;
    const eventObj = {
      id: existing?.id || `evt-${Date.now()}`,
      title: evtTitle.trim(),
      date: evtDate.trim(),
      time: evtTime.trim(),
      venue: evtVenue.trim(),
      deadline: evtDeadline.trim(),
      registrationUrl: evtRegUrl.trim(),
      description: evtDesc.trim(),
      poster: evtPoster.trim(),
      active: evtActive,
    };

    const updated = [...eventsList];
    if (editingEventIndex !== null) {
      updated[editingEventIndex] = eventObj;
      showToast(`Updated event "${eventObj.title}".`);
    } else {
      updated.push(eventObj);
      showToast(`Added upcoming event "${eventObj.title}".`);
    }

    await persistEvents(updated, eventObj, null);
    resetEventForm();
  };

  const handleEditEvent = (idx) => {
    const ev = eventsList[idx];
    setEditingEventIndex(idx);
    setEvtTitle(ev.title || '');
    setEvtDate(ev.date || '');
    setEvtTime(ev.time || '');
    setEvtVenue(ev.venue || '');
    setEvtDeadline(ev.deadline || '');
    setEvtRegUrl(ev.registrationUrl || '');
    setEvtDesc(ev.description || '');
    setEvtPoster(ev.poster || '');
    setEvtActive(ev.active !== false);
  };

  const handleToggleEventActive = async (idx) => {
    const updated = [...eventsList];
    const target = { ...updated[idx], active: !updated[idx].active };
    updated[idx] = target;
    await persistEvents(updated, target, null);
    showToast(`${target.title} marked as ${target.active ? 'Active' : 'Hidden'}.`);
  };

  const handleDeleteEvent = async (idx) => {
    const target = eventsList[idx];
    if (!window.confirm(`Delete event "${target.title}"?`)) return;
    const updated = eventsList.filter((_, i) => i !== idx);
    await persistEvents(updated, null, target.id);
    if (editingEventIndex === idx) resetEventForm();
    showToast(`Deleted "${target.title}".`);
  };

  // Hero News Ticker CRUD handlers
  const resetNewsForm = () => {
    setEditingNewsIndex(null);
    setNewsTitle('');
    setNewsActive(true);
  };

  const persistNews = (updated) => {
    setNewsList(updated);
    localStorage.setItem('iedc_hero_news_v1', JSON.stringify(updated));
    window.dispatchEvent(new Event('iedc_news_updated'));
    syncToSupabase('hero_news', updated);
  };

  const handleSaveNews = (e) => {
    e.preventDefault();
    if (!newsTitle.trim()) {
      showToast('News headline text is required.', true);
      return;
    }
    const existing = editingNewsIndex !== null ? newsList[editingNewsIndex] : null;
    const newsObj = {
      id: existing?.id || `news-${Date.now()}`,
      title: newsTitle.trim(),
      active: newsActive,
    };
    const updated = [...newsList];
    if (editingNewsIndex !== null) {
      updated[editingNewsIndex] = newsObj;
      showToast('Updated hero news headline.');
    } else {
      updated.push(newsObj);
      showToast('Added hero news headline.');
    }
    persistNews(updated);
    resetNewsForm();
  };

  const handleEditNews = (idx) => {
    const item = newsList[idx];
    setEditingNewsIndex(idx);
    setNewsTitle(item.title || '');
    setNewsActive(item.active !== false);
  };

  const handleToggleNewsActive = (idx) => {
    const updated = [...newsList];
    const target = { ...updated[idx], active: !updated[idx].active };
    updated[idx] = target;
    persistNews(updated);
    showToast(`News item marked as ${target.active ? 'Active' : 'Hidden'}.`);
  };

  const handleDeleteNews = (idx) => {
    const target = newsList[idx];
    if (!window.confirm(`Delete news item "${target.title}"?`)) return;
    const updated = newsList.filter((_, i) => i !== idx);
    persistNews(updated);
    if (editingNewsIndex === idx) resetNewsForm();
    showToast('Deleted hero news item.');
  };

  // Activities Cards CRUD handlers
  const resetActivityForm = () => {
    setEditingActivityIndex(null);
    setActTitle('');
    setActTag('');
    setActCompany('');
    setActBlurb('');
    setActImage('');
    setActUrl('');
    setActBgColor('#ffffff');
    setActTextColor('#000000');
    setActActive(true);
  };

  const persistActivities = (updated) => {
    setActivitiesList(updated);
    localStorage.setItem('iedc_activities_v1', JSON.stringify(updated));
    window.dispatchEvent(new Event('iedc_activities_updated'));
    syncToSupabase('activities', updated);
  };

  const handleSaveActivity = (e) => {
    e.preventDefault();
    const titleVal = actTitle.trim();
    const blurbVal = actBlurb.trim();
    const tagVal = (actTag.trim() || 'Programme');
    const companyVal = (actCompany.trim() || 'IEDC SIAS');

    if (!titleVal || !blurbVal) {
      showToast('Activity Title and Description are required.', true);
      return;
    }
    if (titleVal.length > ACT_MAX_TITLE) {
      showToast(`Card Headline must be ${ACT_MAX_TITLE} characters or fewer.`, true);
      return;
    }
    if (blurbVal.length > ACT_MAX_BLURB) {
      showToast(`Description must be ${ACT_MAX_BLURB} characters or fewer.`, true);
      return;
    }
    if (tagVal.length > ACT_MAX_TAG || companyVal.length > ACT_MAX_COMPANY) {
      showToast('Footer Title or Subtitle exceeds character limit.', true);
      return;
    }

    const existing = editingActivityIndex !== null ? activitiesList[editingActivityIndex] : null;
    const activityObj = {
      id: existing?.id || `act-${Date.now()}`,
      title: titleVal,
      tag: tagVal,
      company: companyVal,
      blurb: blurbVal,
      image: actImage.trim() || '/card_ref_0.jpg',
      url: actUrl.trim(),
      bgColor: actBgColor || '#ffffff',
      textColor: actTextColor || '#000000',
      active: actActive,
    };
    const updated = [...activitiesList];
    if (editingActivityIndex !== null) {
      updated[editingActivityIndex] = activityObj;
      showToast(`Updated activity "${activityObj.title}".`);
    } else {
      updated.push(activityObj);
      showToast(`Added activity "${activityObj.title}".`);
    }
    persistActivities(updated);
    resetActivityForm();
  };

  const handleEditActivity = (idx) => {
    const item = activitiesList[idx];
    setEditingActivityIndex(idx);
    setActTitle(item.title || '');
    setActTag(item.tag || '');
    setActCompany(item.company || '');
    setActBlurb(item.blurb || '');
    setActImage(item.image || '');
    setActUrl(item.url || '');
    setActBgColor(item.bgColor || '#ffffff');
    setActTextColor(item.textColor || '#000000');
    setActActive(item.active !== false);
  };

  const handleToggleActivityActive = (idx) => {
    const updated = [...activitiesList];
    const target = { ...updated[idx], active: !updated[idx].active };
    updated[idx] = target;
    persistActivities(updated);
    showToast(`"${target.title}" marked as ${target.active ? 'Active' : 'Hidden'}.`);
  };

  const handleDeleteActivity = (idx) => {
    const target = activitiesList[idx];
    if (!window.confirm(`Delete activity "${target.title}"?`)) return;
    const updated = activitiesList.filter((_, i) => i !== idx);
    persistActivities(updated);
    if (editingActivityIndex === idx) resetActivityForm();
    showToast(`Deleted "${target.title}".`);
  };

  const handleResetDefaultActivities = () => {
    if (!window.confirm('Reset all activity cards back to defaults?')) return;
    persistActivities(DEFAULT_ACTIVITIES);
    resetActivityForm();
    showToast('Reset activity cards to defaults.');
  };

  // Gallery Photos & Customization CRUD handlers
  const resetGalleryForm = () => {
    setEditingGalleryIndex(null);
    setGalSrc('');
    setGalAlt('');
    setGalActive(true);
  };

  const persistGalleryPhotos = (updated) => {
    setGalleryList(updated);
    localStorage.setItem('iedc_gallery_photos_v1', JSON.stringify(updated));
    window.dispatchEvent(new Event('iedc_gallery_updated'));
    syncToSupabase('gallery_photos', updated);
  };

  const handleSaveGalleryPhoto = (e) => {
    e.preventDefault();
    if (!galSrc.trim()) {
      showToast('Image URL or uploaded photo is required.', true);
      return;
    }
    const existing = editingGalleryIndex !== null ? galleryList[editingGalleryIndex] : null;
    const photoObj = {
      id: existing?.id || `gal-${Date.now()}`,
      src: galSrc.trim(),
      alt: galAlt.trim() || 'IEDC Moment',
      active: galActive,
    };
    const updated = [...galleryList];
    if (editingGalleryIndex !== null) {
      updated[editingGalleryIndex] = photoObj;
      showToast(`Updated gallery photo "${photoObj.alt}".`);
    } else {
      updated.unshift(photoObj);
      showToast(`Added gallery photo "${photoObj.alt}".`);
    }
    persistGalleryPhotos(updated);
    resetGalleryForm();
  };

  const handleEditGalleryPhoto = (idx) => {
    const item = galleryList[idx];
    setEditingGalleryIndex(idx);
    setGalSrc(item.src || '');
    setGalAlt(item.alt || '');
    setGalActive(item.active !== false);
  };

  const handleToggleGalleryActive = (idx) => {
    const updated = [...galleryList];
    const target = { ...updated[idx], active: !updated[idx].active };
    updated[idx] = target;
    persistGalleryPhotos(updated);
    showToast(`"${target.alt || 'Photo'}" marked as ${target.active ? 'Active' : 'Hidden'}.`);
  };

  const handleDeleteGalleryPhoto = (idx) => {
    const target = galleryList[idx];
    if (!window.confirm(`Delete gallery photo "${target.alt || 'Photo'}"?`)) return;
    const updated = galleryList.filter((_, i) => i !== idx);
    persistGalleryPhotos(updated);
    if (editingGalleryIndex === idx) resetGalleryForm();
    showToast('Deleted gallery photo.');
  };

  const handleResetDefaultGallery = () => {
    if (!window.confirm('Reset gallery photos and text back to defaults?')) return;
    persistGalleryPhotos(DEFAULT_GALLERY_PHOTOS);
    localStorage.setItem('iedc_gallery_config_v1', JSON.stringify(DEFAULT_GALLERY_CONFIG));
    syncToSupabase('gallery_config', DEFAULT_GALLERY_CONFIG);
    setGalTitle(DEFAULT_GALLERY_CONFIG.title);
    setGalSubtitle(DEFAULT_GALLERY_CONFIG.subtitle);
    setGalBrowseLabel(DEFAULT_GALLERY_CONFIG.browseLabel);
    setGalBrowseUrl(DEFAULT_GALLERY_CONFIG.browseUrl);
    window.dispatchEvent(new Event('iedc_gallery_updated'));
    resetGalleryForm();
    showToast('Reset gallery to defaults.');
  };

  const handleSaveGalleryConfig = (e) => {
    e.preventDefault();
    const cfg = {
      title: galTitle.trim() || DEFAULT_GALLERY_CONFIG.title,
      subtitle: galSubtitle.trim() || DEFAULT_GALLERY_CONFIG.subtitle,
      browseLabel: galBrowseLabel.trim() || DEFAULT_GALLERY_CONFIG.browseLabel,
      browseUrl: galBrowseUrl.trim() || DEFAULT_GALLERY_CONFIG.browseUrl,
    };
    localStorage.setItem('iedc_gallery_config_v1', JSON.stringify(cfg));
    window.dispatchEvent(new Event('iedc_gallery_updated'));
    syncToSupabase('gallery_config', cfg);
    showToast('Saved gallery text & button settings.');
  };

  // Filter lists
  const filteredList = members.filter(member => {
    const query = searchQuery.toLowerCase().trim();
    return (
      member.name.toLowerCase().includes(query) ||
      member.role.toLowerCase().includes(query) ||
      member.id.toLowerCase().includes(query) ||
      (member.dept && member.dept.toLowerCase().includes(query))
    );
  }).sort(sortMembersByIdNumber);

  if (!isAuthenticated) {
    return (
      <div className="modal-overlay open" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#030712' }}>
        <div className="modal-card" style={{ maxWidth: '400px', width: '100%', textAlign: 'center', border: '1px solid rgba(255, 255, 255, 0.1)', background: 'rgba(13, 17, 23, 0.95)', backdropFilter: 'blur(20px)' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
            <img src="/IEDC LOGOS.png" alt="IEDC Logo" style={{ height: '60px', width: 'auto', objectFit: 'contain' }} />
          </div>
          <h2 className="modal-name" style={{ fontSize: '1.6rem', marginBottom: '0.5rem', letterSpacing: '-0.02em', color: '#ffffff' }}>Admin Authentication</h2>
          <p style={{ color: '#9ca3af', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            Please enter the administrator password to manage the Innovators Directory.
          </p>
          
          <form onSubmit={handleLoginSubmit}>
            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <input 
                type="password" 
                className="form-control" 
                placeholder="Enter password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                style={{ textAlign: 'center', padding: '0.75rem', fontSize: '1rem' }}
                autoFocus
                required
                suppressHydrationWarning
              />
            </div>
            
            {loginError && (
              <div style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: '1rem', fontWeight: 500 }}>
                {loginError}
              </div>
            )}
            
            <button 
              type="submit" 
              className="btn-premium btn-save" 
              style={{ width: '100%', padding: '0.75rem', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              suppressHydrationWarning
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
              Unlock Admin Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-view" id="adminView" style={{ display: 'block', paddingTop: '3rem' }}>
      <div className="admin-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <img src="/IEDC LOGOS.png" alt="IEDC Logo" style={{ height: '45px', width: 'auto', objectFit: 'contain' }} />
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.02em' }}>Admin Portal</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-premium btn-save"
            onClick={async () => {
              const results = await Promise.all([
                saveSiteContent('upcoming_events', eventsList),
                saveSiteContent('hero_news', newsList),
                saveSiteContent('activities', activitiesList),
                saveSiteContent('gallery_photos', galleryList),
                saveSiteContent('gallery_config', {
                  title: galTitle.trim() || DEFAULT_GALLERY_CONFIG.title,
                  subtitle: galSubtitle.trim() || DEFAULT_GALLERY_CONFIG.subtitle,
                  browseLabel: galBrowseLabel.trim() || DEFAULT_GALLERY_CONFIG.browseLabel,
                  browseUrl: galBrowseUrl.trim() || DEFAULT_GALLERY_CONFIG.browseUrl,
                }),
              ]);
              const failed = results.find((r) => !r.ok);
              if (failed) {
                showToast(`Sync failed: ${failed.error}. Run supabase_setup.sql in Supabase first.`, true);
              } else {
                showToast('All Events, News, Activities & Gallery synced to Supabase!');
              }
            }}
          >
            Sync Local → Cloud
          </button>
          <button className="btn-premium btn-secondary" onClick={() => router.push('/leads')}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0z"></path><circle cx="12" cy="12" r="3"></circle></svg> View Directory
          </button>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="admin-nav" id="adminNav">
        <button 
          className={`admin-nav-btn ${activeTab === 'list' ? 'active' : ''}`} 
          onClick={() => setActiveTab('list')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg> All Members
        </button>
        <button 
          className={`admin-nav-btn ${activeTab === 'form' ? 'active' : ''}`}
          onClick={() => {
            setFormOriginalId('');
            setFormId('');
            setFormName('');
            setFormRole('');
            setFormDept('');
            setFormSidebarRole('');
            setFormTier('leadership');
            setFormJoined('');
            setFormStatus('active');
            setFormEmail('');
            setFormLinkedin('');
            setFormGithub('');
            setFormSkills('');
            setFormBio('');
            setFormPhotoUrl('');
            setUploadedBase64('');
            setActiveTab('form');
            setTimeout(handleAutoGenerateId, 50);
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><line x1="19" y1="8" x2="19" y2="14"></line><line x1="22" y1="11" x2="16" y2="11"></line></svg> Add Member
        </button>
        <button 
          className={`admin-nav-btn ${activeTab === 'events' ? 'active' : ''}`}
          onClick={() => setActiveTab('events')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg> Upcoming Events
        </button>
        <button 
          className={`admin-nav-btn ${activeTab === 'news' ? 'active' : ''}`}
          onClick={() => setActiveTab('news')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"></path><path d="M18 14h-8"></path><path d="M15 18h-5"></path><path d="M10 6h8v4h-8V6Z"></path></svg> Hero News
        </button>
        <button 
          className={`admin-nav-btn ${activeTab === 'activities' ? 'active' : ''}`}
          onClick={() => setActiveTab('activities')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect></svg> Activities
        </button>
        <button 
          className={`admin-nav-btn ${activeTab === 'gallery' ? 'active' : ''}`}
          onClick={() => setActiveTab('gallery')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg> Gallery
        </button>
      </div>

      {/* TAB 1: ALL MEMBERS LIST */}
      {activeTab === 'list' && (
        <div className="admin-tab-panel" id="panel-list">
          <div className="admin-card">
            <div className="admin-card-title">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#05f0a1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              <span>Member Directory Control Panel</span>
            </div>

            <div className="admin-controls-bar">
              <input 
                type="text" 
                className="form-control admin-search-input"
                placeholder="Search members by name, role, ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button 
                className="btn-premium btn-save"
                onClick={() => {
                  setFormOriginalId('');
                  setFormId('');
                  setFormName('');
                  setFormRole('');
                  setFormDept('');
                  setFormSidebarRole('');
                  setFormTier('leadership');
                  setFormJoined('');
                  setFormStatus('active');
                  setFormEmail('');
                  setFormLinkedin('');
                  setFormGithub('');
                  setFormSkills('');
                  setFormBio('');
                  setFormPhotoUrl('');
                  setUploadedBase64('');
                  setActiveTab('form');
                  setTimeout(handleAutoGenerateId, 50);
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><line x1="19" y1="8" x2="19" y2="14"></line><line x1="22" y1="11" x2="16" y2="11"></line></svg> Add New Member
              </button>
            </div>

            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Role & Dept</th>
                    <th>Tier</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th style={{ width: '100px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredList.map(member => {
                    const avatarSrc = member.avatar || defaultAvatar;
                    const tierName = member.tier === 'leadership' ? 'Leadership' : (member.tier === 'core' ? 'Core Committee' : 'Assistant');
                    return (
                      <tr key={member.id}>
                        <td>
                          <div className="admin-member-cell">
                            <img className="admin-avatar-mini" src={avatarSrc} alt={member.name} />
                            <div>
                              <div className="admin-member-name">{member.name}</div>
                              <div className="admin-member-id">{member.id}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{member.role}</div>
                          <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{member.dept || ''}</div>
                        </td>
                        <td>
                          <span className={`admin-tier-badge badge-${member.tier}`}>{tierName}</span>
                        </td>
                        <td style={{ color: '#9ca3af', fontSize: '0.85rem' }}>{member.joined}</td>
                        <td>
                          <div className="admin-status-toggle" onClick={(e) => handleToggleStatus(member.id, e)} style={{ cursor: 'pointer' }}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={member.status === 'active' ? '#05f0a1' : '#6b7280'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={member.status === 'active' ? 'M22 11.08V12a10 10 0 1 1-5.93-9.14' : 'M22 12A10 10 0 1 1 12 2a10 10 0 0 1 10 10z'}></path>{member.status === 'active' && <polyline points="22 4 12 14.01 9 11.01"></polyline>}</svg>
                            <span style={{ fontSize: '0.8rem', color: member.status === 'active' ? '#ffffff' : '#6b7280', marginLeft: '0.25rem' }}>
                              {member.status === 'active' ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="admin-table-actions">
                            <button 
                              className="btn-premium btn-edit" 
                              style={{ padding: '0.4rem', borderRadius: '6px' }} 
                              onClick={() => handleEditMember(member.id)}
                              title="Edit Member Card"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
                            </button>
                            <button 
                              className="btn-premium btn-secondary" 
                              style={{ padding: '0.4rem', borderRadius: '6px', marginLeft: '0.35rem', backgroundColor: 'rgba(5, 240, 161, 0.15)', borderColor: 'rgba(5, 240, 161, 0.3)' }} 
                              onClick={() => setActiveQrMember(member)}
                              title="Get Member QR Code"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#05f0a1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="5" height="5" x="3" y="3" rx="1"></rect><rect width="5" height="5" x="16" y="3" rx="1"></rect><rect width="5" height="5" x="3" y="16" rx="1"></rect><path d="M21 16V21H16"></path><path d="M12 21v-9"></path><path d="M21 12h-9"></path></svg>
                            </button>
                            <button 
                              className="btn-premium btn-delete" 
                              style={{ padding: '0.4rem', borderRadius: '6px', marginLeft: '0.35rem' }} 
                              onClick={() => handleDeleteMember(member.id)}
                              title="Delete Member Card"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ADD/EDIT MEMBER FORM */}
      {activeTab === 'form' && (
        <div className="admin-tab-panel" id="panel-form" style={{ display: 'block' }}>
          <div className="admin-grid-two-col">
            <div className="admin-card">
              <div className="admin-card-title" id="formTitleText">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#05f0a1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><line x1="19" y1="8" x2="19" y2="14"></line><line x1="22" y1="11" x2="16" y2="11"></line></svg>
                <span>{formOriginalId ? 'Edit Member Card' : 'Add New Member Card'}</span>
              </div>

              <form id="memberForm" onSubmit={handleSaveMember}>
                <div className="form-grid-two-col" style={{ marginBottom: '1.25rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="member_id">Member ID</label>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <input 
                        type="text" 
                        id="member_id" 
                        className="form-control" 
                        style={{ flex: 1 }}
                        placeholder="e.g. iedc-exe-0003" 
                        value={formId}
                        onChange={(e) => setFormId(e.target.value)}
                        required 
                      />
                      <button 
                        type="button" 
                        className="btn-premium btn-generate" 
                        onClick={handleAutoGenerateId}
                        style={{ margin: 0 }}
                      >
                        Auto ID
                      </button>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="member_name">Full Name</label>
                    <input 
                      type="text" 
                      id="member_name" 
                      className="form-control" 
                      placeholder="e.g. John Doe" 
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      required 
                    />
                  </div>
                </div>

                <div className="form-grid-three-col" style={{ marginBottom: '1.25rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="member_role">Role Title</label>
                    <input 
                      type="text" 
                      id="member_role" 
                      className="form-control" 
                      placeholder="e.g. Chief Marketing Officer" 
                      value={formRole}
                      onChange={(e) => setFormRole(e.target.value)}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="member_acronym">Role Acronym</label>
                    <input 
                      type="text" 
                      id="member_acronym" 
                      className="form-control" 
                      placeholder="e.g. CMO, CEO, NODAL" 
                      value={formAcronym}
                      onChange={(e) => setFormAcronym(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="member_dept">Department / Committee</label>
                    <input 
                      type="text" 
                      id="member_dept" 
                      className="form-control" 
                      placeholder="e.g. Executive Board"
                      value={formDept}
                      onChange={(e) => setFormDept(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-grid-three-col" style={{ marginBottom: '1.25rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="member_tier">Directory Tier</label>
                    <select 
                      id="member_tier" 
                      className="form-select" 
                      value={formTier}
                      onChange={(e) => setFormTier(e.target.value)}
                      required
                    >
                      <option value="leadership">Executive Board & Leadership</option>
                      <option value="core">Core Committee</option>
                      <option value="member">Assistant</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="member_joined">Joined Date</label>
                    <input 
                      type="text" 
                      id="member_joined" 
                      className="form-control" 
                      placeholder="e.g. Jun 2024" 
                      value={formJoined}
                      onChange={(e) => setFormJoined(e.target.value)}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="member_status">Member Status</label>
                    <select 
                      id="member_status" 
                      className="form-select" 
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value)}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid-three-col" style={{ marginBottom: '1.25rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="member_email">Email Address</label>
                    <input 
                      type="email" 
                      id="member_email" 
                      className="form-control" 
                      placeholder="e.g. email@domain.com" 
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="member_phone">Phone / Contact Number</label>
                    <input 
                      type="text" 
                      id="member_phone" 
                      className="form-control" 
                      placeholder="e.g. 7025161262"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="member_linkedin">LinkedIn URL</label>
                    <input 
                      type="url" 
                      id="member_linkedin" 
                      className="form-control" 
                      placeholder="e.g. https://linkedin.com/in/username"
                      value={formLinkedin}
                      onChange={(e) => setFormLinkedin(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                  <label className="form-label" htmlFor="member_skills">Core Capabilities (comma-separated)</label>
                  <input 
                    type="text" 
                    id="member_skills" 
                    className="form-control" 
                    placeholder="e.g. Marketing Strategy, Growth, Leadership"
                    value={formSkills}
                    onChange={(e) => setFormSkills(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                  <label className="form-label" htmlFor="member_bio">Short Professional Bio</label>
                  <textarea 
                    id="member_bio" 
                    className="form-textarea" 
                    placeholder="Explain the member's profile description..."
                    value={formBio}
                    onChange={(e) => setFormBio(e.target.value)}
                  ></textarea>
                </div>

                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label className="form-label">Profile Photo (Drag & Drop or URL)</label>
                  <div className="upload-row">
                    <div 
                      className={`upload-zone ${isDragOver ? 'dragover' : ''}`}
                      id="uploadDropZone"
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current.click()}
                      style={{ cursor: 'pointer' }}
                    >
                      <input 
                        type="file" 
                        id="member_photo_file" 
                        accept="image/*" 
                        style={{ display: 'none' }} 
                        ref={fileInputRef}
                        onChange={(e) => {
                          if (e.target.files.length > 0) {
                            processPhotoFile(e.target.files[0]);
                          }
                        }}
                      />
                      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="upload-icon"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                      <span className="upload-text">Drag & drop photo here or <strong>browse</strong></span>
                      <span className="upload-subtext">JPG, PNG, WebP supported. Re-sized automatically.</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', justifyContent: 'space-between' }}>
                      <div className="form-group">
                        <label className="form-label" htmlFor="member_photo_url" style={{ fontSize: '0.75rem' }}>Or Image URL</label>
                        <input 
                          type="text" 
                          id="member_photo_url" 
                          className="form-control" 
                          placeholder="https://image-path.jpg"
                          style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
                          value={formPhotoUrl}
                          onChange={(e) => {
                            setFormPhotoUrl(e.target.value);
                            setUploadedBase64('');
                          }}
                        />
                      </div>
                      <button 
                        type="button" 
                        className="btn-premium btn-secondary" 
                        style={{ fontSize: '0.8rem', padding: '0.5rem' }}
                        onClick={() => fileInputRef.current.click()}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"></rect><circle cx="9" cy="9" r="2"></circle><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path></svg> Select File
                      </button>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '1.5rem' }}>
                  <button type="button" className="btn-premium btn-secondary" onClick={handleCancelForm}>Cancel</button>
                  <button type="submit" className="btn-premium btn-save">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg> Save Member Card
                  </button>
                </div>
              </form>
            </div>

            {/* Live Preview Column */}
            <div className="preview-column">
              <div className="preview-title">Live ID Card Preview</div>
              <div className="preview-card-wrapper" id="previewCardWrapper">
                <MemberCard member={dummyMember} isPreview={true} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: UPCOMING EVENTS MANAGER */}
      {activeTab === 'events' && (
        <div className="admin-tab-panel" id="panel-events">
          <div className="admin-form-grid">
            {/* Events List Column */}
            <div className="admin-card">
              <div className="admin-card-title" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#05f0a1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                  <span>Upcoming Events ({eventsList.length})</span>
                </div>
                <button type="button" className="btn-premium btn-save" onClick={resetEventForm}>
                  + New Event
                </button>
              </div>

              {eventsList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#9ca3af' }}>
                  No upcoming events added yet. Use the form to create one.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {eventsList.map((ev, idx) => (
                    <div
                      key={ev.id || idx}
                      style={{
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '12px',
                        padding: '1rem 1.15rem',
                        background: editingEventIndex === idx ? 'rgba(5, 240, 161, 0.06)' : 'rgba(255,255,255,0.02)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#ffffff' }}>{ev.title}</div>
                          <div style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.2rem' }}>
                            {ev.date}{ev.time ? ` · ${ev.time}` : ''}{ev.venue ? ` · ${ev.venue}` : ''}
                          </div>
                        </div>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '0.2rem 0.6rem',
                            borderRadius: '999px',
                            background: ev.active !== false ? 'rgba(5, 240, 161, 0.16)' : 'rgba(239, 68, 68, 0.16)',
                            color: ev.active !== false ? '#05f0a1' : '#f87171',
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em',
                          }}
                        >
                          {ev.active !== false ? 'Active' : 'Hidden'}
                        </span>
                      </div>

                      {ev.description && (
                        <p style={{ fontSize: '0.84rem', color: '#d1d5db', margin: 0, lineHeight: 1.45 }}>
                          {ev.description}
                        </p>
                      )}

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn-premium btn-secondary"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                          onClick={() => handleEditEvent(idx)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-premium btn-secondary"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                          onClick={() => handleToggleEventActive(idx)}
                        >
                          {ev.active !== false ? 'Hide' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          className="btn-premium btn-danger"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)' }}
                          onClick={() => handleDeleteEvent(idx)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add / Edit Event Form Column */}
            <div className="admin-card">
              <div className="admin-card-title">
                <span>{editingEventIndex !== null ? 'Edit Upcoming Event' : 'Add New Upcoming Event'}</span>
              </div>
              <form onSubmit={handleSaveEvent} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="evt_title">Event Title *</label>
                  <input
                    id="evt_title"
                    type="text"
                    className="form-control"
                    placeholder="e.g. IEDC SIAS Annual Hackathon"
                    value={evtTitle}
                    onChange={(e) => setEvtTitle(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="evt_date">Event Date *</label>
                    <input
                      id="evt_date"
                      type="date"
                      className="form-control"
                      value={evtDate}
                      onChange={(e) => setEvtDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="evt_time">Time</label>
                    <input
                      id="evt_time"
                      type="text"
                      className="form-control"
                      placeholder="e.g. 09:30 AM"
                      value={evtTime}
                      onChange={(e) => setEvtTime(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="evt_venue">Venue</label>
                    <input
                      id="evt_venue"
                      type="text"
                      className="form-control"
                      placeholder="e.g. Main Auditorium, SIAS"
                      value={evtVenue}
                      onChange={(e) => setEvtVenue(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="evt_deadline">Registration Deadline</label>
                    <input
                      id="evt_deadline"
                      type="date"
                      className="form-control"
                      value={evtDeadline}
                      onChange={(e) => setEvtDeadline(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="evt_reg_url">Registration URL</label>
                  <input
                    id="evt_reg_url"
                    type="url"
                    className="form-control"
                    placeholder="https://..."
                    value={evtRegUrl}
                    onChange={(e) => setEvtRegUrl(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="evt_poster">Event Poster (URL or Upload)</label>
                  <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                    <input
                      id="evt_poster"
                      type="text"
                      className="form-control"
                      placeholder="/poster.jpg or https://..."
                      value={evtPoster}
                      onChange={(e) => setEvtPoster(e.target.value)}
                    />
                    <input
                      ref={evtPosterInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (ev) => setEvtPoster(String(ev.target?.result || ''));
                        reader.readAsDataURL(file);
                      }}
                    />
                    <button
                      type="button"
                      className="btn-premium btn-secondary"
                      style={{ whiteSpace: 'nowrap', padding: '0.55rem 0.9rem', fontSize: '0.8rem' }}
                      onClick={() => evtPosterInputRef.current?.click()}
                    >
                      Upload Poster
                    </button>
                  </div>
                  {evtPoster && (
                    <div style={{ marginTop: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <img
                        src={evtPoster}
                        alt="Event poster preview"
                        style={{ width: '56px', height: '72px', objectFit: 'cover', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)' }}
                      />
                      <button
                        type="button"
                        className="btn-premium btn-secondary"
                        style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem' }}
                        onClick={() => setEvtPoster('')}
                      >
                        Remove Poster
                      </button>
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="evt_desc">Description</label>
                  <textarea
                    id="evt_desc"
                    className="form-control"
                    rows={3}
                    placeholder="Brief description of the event..."
                    value={evtDesc}
                    onChange={(e) => setEvtDesc(e.target.value)}
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.9rem', color: '#e5e7eb', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={evtActive}
                    onChange={(e) => setEvtActive(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#05f0a1' }}
                  />
                  Show this event on the website (Active)
                </label>

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  {editingEventIndex !== null && (
                    <button type="button" className="btn-premium btn-secondary" onClick={resetEventForm}>
                      Cancel Edit
                    </button>
                  )}
                  <button type="submit" className="btn-premium btn-save">
                    {editingEventIndex !== null ? 'Update Event' : 'Save Event'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: HERO NEWS TICKER MANAGER */}
      {activeTab === 'news' && (
        <div className="admin-tab-panel" id="panel-news">
          <div className="admin-form-grid">
            {/* News List Column */}
            <div className="admin-card">
              <div className="admin-card-title" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#05f0a1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"></path><path d="M18 14h-8"></path><path d="M15 18h-5"></path><path d="M10 6h8v4h-8V6Z"></path></svg>
                  <span>Hero News Ticker ({newsList.length})</span>
                </div>
                <button type="button" className="btn-premium btn-save" onClick={resetNewsForm}>
                  + New Headline
                </button>
              </div>

              {newsList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#9ca3af' }}>
                  No news headlines configured. Add one using the form.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {newsList.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      style={{
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '12px',
                        padding: '0.95rem 1.1rem',
                        background: editingNewsIndex === idx ? 'rgba(5, 240, 161, 0.06)' : 'rgba(255,255,255,0.02)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.55rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#ffffff', lineHeight: 1.4 }}>
                          {item.title}
                        </div>
                        <span
                          style={{
                            flexShrink: 0,
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '0.2rem 0.6rem',
                            borderRadius: '999px',
                            background: item.active !== false ? 'rgba(5, 240, 161, 0.16)' : 'rgba(239, 68, 68, 0.16)',
                            color: item.active !== false ? '#05f0a1' : '#f87171',
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em',
                          }}
                        >
                          {item.active !== false ? 'Active' : 'Hidden'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn-premium btn-secondary"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                          onClick={() => handleEditNews(idx)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-premium btn-secondary"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                          onClick={() => handleToggleNewsActive(idx)}
                        >
                          {item.active !== false ? 'Hide' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          className="btn-premium btn-danger"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)' }}
                          onClick={() => handleDeleteNews(idx)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add / Edit News Form Column */}
            <div className="admin-card">
              <div className="admin-card-title">
                <span>{editingNewsIndex !== null ? 'Edit Hero News Headline' : 'Add Hero News Headline'}</span>
              </div>
              <form onSubmit={handleSaveNews} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="news_title">News Headline Text *</label>
                  <textarea
                    id="news_title"
                    className="form-control"
                    rows={3}
                    placeholder="e.g. Idea Fest 2026 Registration Open · KSUM Pre-Seed Grants Active"
                    value={newsTitle}
                    onChange={(e) => setNewsTitle(e.target.value)}
                    required
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.9rem', color: '#e5e7eb', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={newsActive}
                    onChange={(e) => setNewsActive(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#05f0a1' }}
                  />
                  Show in Hero News Ticker (Active)
                </label>

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  {editingNewsIndex !== null && (
                    <button type="button" className="btn-premium btn-secondary" onClick={resetNewsForm}>
                      Cancel Edit
                    </button>
                  )}
                  <button type="submit" className="btn-premium btn-save">
                    {editingNewsIndex !== null ? 'Update Headline' : 'Save Headline'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ACTIVITIES CAROUSEL MANAGER */}
      {activeTab === 'activities' && (
        <div className="admin-tab-panel" id="panel-activities">
          <div className="admin-form-grid">
            {/* Activities List Column */}
            <div className="admin-card">
              <div className="admin-card-title" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#05f0a1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect></svg>
                  <span>Activities Cards ({activitiesList.length})</span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn-premium btn-secondary" style={{ fontSize: '0.78rem', padding: '0.45rem 0.75rem' }} onClick={handleResetDefaultActivities}>
                    Reset Defaults
                  </button>
                  <button type="button" className="btn-premium btn-save" onClick={resetActivityForm}>
                    + New Card
                  </button>
                </div>
              </div>

              {activitiesList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#9ca3af' }}>
                  No activity cards configured. Add one or click Reset Defaults.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {activitiesList.map((act, idx) => (
                    <div
                      key={act.id || idx}
                      style={{
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '12px',
                        padding: '1rem 1.15rem',
                        background: editingActivityIndex === idx ? 'rgba(5, 240, 161, 0.06)' : 'rgba(255,255,255,0.02)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.6rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', minWidth: 0, flex: 1 }}>
                          {act.image && (
                            <img
                              src={act.image}
                              alt={act.title}
                              style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)', flexShrink: 0 }}
                            />
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#ffffff' }}>{act.title}</div>
                            <div style={{ fontSize: '0.78rem', color: '#9ca3af', marginTop: '0.15rem' }}>
                              {act.tag || 'Programme'}{act.company ? ` · ${act.company}` : ''}
                            </div>
                          </div>
                        </div>
                        <span
                          style={{
                            flexShrink: 0,
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '0.2rem 0.6rem',
                            borderRadius: '999px',
                            background: act.active !== false ? 'rgba(5, 240, 161, 0.16)' : 'rgba(239, 68, 68, 0.16)',
                            color: act.active !== false ? '#05f0a1' : '#f87171',
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em',
                          }}
                        >
                          {act.active !== false ? 'Active' : 'Hidden'}
                        </span>
                      </div>

                      {act.blurb && (
                        <p style={{ fontSize: '0.82rem', color: '#d1d5db', margin: 0, lineHeight: 1.45 }}>
                          {act.blurb}
                        </p>
                      )}

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                        <button
                          type="button"
                          className="btn-premium btn-secondary"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                          onClick={() => handleEditActivity(idx)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-premium btn-secondary"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                          onClick={() => handleToggleActivityActive(idx)}
                        >
                          {act.active !== false ? 'Hide' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          className="btn-premium btn-danger"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)' }}
                          onClick={() => handleDeleteActivity(idx)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add / Edit Activity Form Column */}
            <div className="admin-card">
              <div className="admin-card-title">
                <span>{editingActivityIndex !== null ? 'Edit Activity Card' : 'Add Activity Card'}</span>
              </div>
              <form onSubmit={handleSaveActivity} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="form-label" htmlFor="act_title">Card Headline *</label>
                    <span style={{ fontSize: '0.72rem', color: actTitle.length >= ACT_MAX_TITLE ? '#f87171' : '#9ca3af' }}>
                      {actTitle.length} / {ACT_MAX_TITLE}
                    </span>
                  </div>
                  <input
                    id="act_title"
                    type="text"
                    className="form-control"
                    placeholder="e.g. IDEA TO PROTOTYPE, HANDS-ON"
                    maxLength={ACT_MAX_TITLE}
                    value={actTitle}
                    onChange={(e) => setActTitle(e.target.value.slice(0, ACT_MAX_TITLE))}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className="form-label" htmlFor="act_tag">Footer Title</label>
                      <span style={{ fontSize: '0.7rem', color: actTag.length >= ACT_MAX_TAG ? '#f87171' : '#9ca3af' }}>
                        {actTag.length}/{ACT_MAX_TAG}
                      </span>
                    </div>
                    <input
                      id="act_tag"
                      type="text"
                      className="form-control"
                      placeholder="e.g. Bootcamps"
                      maxLength={ACT_MAX_TAG}
                      value={actTag}
                      onChange={(e) => setActTag(e.target.value.slice(0, ACT_MAX_TAG))}
                    />
                  </div>
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className="form-label" htmlFor="act_company">Footer Subtitle</label>
                      <span style={{ fontSize: '0.7rem', color: actCompany.length >= ACT_MAX_COMPANY ? '#f87171' : '#9ca3af' }}>
                        {actCompany.length}/{ACT_MAX_COMPANY}
                      </span>
                    </div>
                    <input
                      id="act_company"
                      type="text"
                      className="form-control"
                      placeholder="e.g. Innovation Lab"
                      maxLength={ACT_MAX_COMPANY}
                      value={actCompany}
                      onChange={(e) => setActCompany(e.target.value.slice(0, ACT_MAX_COMPANY))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="form-label" htmlFor="act_blurb">Description *</label>
                    <span style={{ fontSize: '0.72rem', color: actBlurb.length >= ACT_MAX_BLURB ? '#f87171' : '#9ca3af' }}>
                      {actBlurb.length} / {ACT_MAX_BLURB}
                    </span>
                  </div>
                  <textarea
                    id="act_blurb"
                    className="form-control"
                    rows={4}
                    placeholder="Describe this activity or programme..."
                    maxLength={ACT_MAX_BLURB}
                    value={actBlurb}
                    onChange={(e) => setActBlurb(e.target.value.slice(0, ACT_MAX_BLURB))}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="act_bg_color">Card Background Color</label>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <input
                        id="act_bg_color"
                        type="color"
                        value={actBgColor}
                        onChange={(e) => setActBgColor(e.target.value)}
                        style={{ width: '40px', height: '36px', padding: '2px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', cursor: 'pointer' }}
                      />
                      <input
                        type="text"
                        className="form-control"
                        value={actBgColor}
                        onChange={(e) => setActBgColor(e.target.value)}
                        style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="act_text_color">Card Text Color</label>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <input
                        id="act_text_color"
                        type="color"
                        value={actTextColor}
                        onChange={(e) => setActTextColor(e.target.value)}
                        style={{ width: '40px', height: '36px', padding: '2px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', cursor: 'pointer' }}
                      />
                      <input
                        type="text"
                        className="form-control"
                        value={actTextColor}
                        onChange={(e) => setActTextColor(e.target.value)}
                        style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="act_image">Card Photo (Upload &amp; Crop 4:3, or URL)</label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      id="act_image"
                      type="text"
                      className="form-control"
                      placeholder="/card_ref_0.jpg or https://..."
                      value={actImage}
                      onChange={(e) => setActImage(e.target.value)}
                    />
                    <input
                      ref={actImgInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          if (ev.target?.result) {
                            setCropModalSrc(String(ev.target.result));
                          }
                        };
                        reader.readAsDataURL(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      className="btn-premium btn-secondary"
                      style={{ whiteSpace: 'nowrap', padding: '0.55rem 0.9rem', fontSize: '0.8rem' }}
                      onClick={() => actImgInputRef.current?.click()}
                    >
                      Upload &amp; Crop
                    </button>
                  </div>
                  {actImage && (
                    <div style={{ marginTop: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <img
                        src={actImage}
                        alt="Activity preview"
                        style={{ width: '96px', height: '72px', objectFit: 'cover', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)' }}
                      />
                      <button
                        type="button"
                        className="btn-premium btn-secondary"
                        style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem' }}
                        onClick={() => setCropModalSrc(actImage)}
                      >
                        Crop Photo
                      </button>
                      <button
                        type="button"
                        className="btn-premium btn-secondary"
                        style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem' }}
                        onClick={() => setActImage('')}
                      >
                        Remove Photo
                      </button>
                    </div>
                  )}
                </div>

                {/* Live Card Preview */}
                <div style={{ marginTop: '0.25rem', padding: '1rem', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#05f0a1' }}>
                      Live Card Preview
                    </span>
                    <button
                      type="button"
                      onClick={() => { setActBgColor('#ffffff'); setActTextColor('#000000'); }}
                      style={{ background: 'transparent', border: 'none', color: '#9ca3af', fontSize: '0.72rem', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Reset Colors
                    </button>
                  </div>
                  <div
                    style={{
                      maxWidth: '300px',
                      margin: '0 auto',
                      background: actBgColor || '#ffffff',
                      color: actTextColor || '#000000',
                      borderRadius: '20px',
                      border: '3.5px solid #000000',
                      boxShadow: '8px 8px 0 #000000',
                      padding: '18px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "'Space Grotesk', Impact, sans-serif",
                        fontSize: '16px',
                        fontWeight: 900,
                        lineHeight: 1.15,
                        letterSpacing: '-0.025em',
                        textTransform: 'uppercase',
                        color: actTextColor || '#000000',
                        marginBottom: '10px',
                        overflowWrap: 'break-word',
                      }}
                    >
                      {actTitle.trim() || 'IDEA TO PROTOTYPE, HANDS-ON'}
                    </div>
                    <div
                      style={{
                        width: '100%',
                        aspectRatio: '4 / 3',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        border: '2px solid #000000',
                        boxShadow: '4px 4px 0 #000000',
                        marginBottom: '12px',
                        background: '#000000',
                      }}
                    >
                      <img
                        src={actImage.trim() || '/card_ref_0.jpg'}
                        alt="Card preview"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                    <p
                      style={{
                        fontFamily: "'Space Grotesk', system-ui, sans-serif",
                        fontSize: '11px',
                        lineHeight: 1.45,
                        color: actTextColor || '#000000',
                        opacity: 0.9,
                        fontWeight: 500,
                        margin: 0,
                        overflowWrap: 'break-word',
                      }}
                    >
                      {actBlurb.trim() || 'Describe this activity or programme here. Keep it concise so it fits cleanly inside the card.'}
                    </p>
                    <div
                      style={{
                        width: '100%',
                        height: '1px',
                        background: actTextColor || '#000000',
                        opacity: 0.16,
                        margin: '12px 0 10px',
                      }}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: actTextColor || '#000000' }}>
                          {actTag.trim() || 'Bootcamps'}
                        </span>
                        <span style={{ fontSize: '10.5px', color: actTextColor || '#000000', opacity: 0.72 }}>
                          {actCompany.trim() || 'Innovation Lab'}
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          background: '#0a0c0a',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          border: '1.5px solid #000000',
                        }}
                      >
                        <img
                          src="/assets/images/iedc-logo-new.png"
                          alt="IEDC SIAS"
                          style={{ height: '24px', width: 'auto', objectFit: 'contain', display: 'block' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="act_url">Arrow Link URL (Optional)</label>
                  <input
                    id="act_url"
                    type="url"
                    className="form-control"
                    placeholder="https://..."
                    value={actUrl}
                    onChange={(e) => setActUrl(e.target.value)}
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.9rem', color: '#e5e7eb', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={actActive}
                    onChange={(e) => setActActive(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#05f0a1' }}
                  />
                  Show in Activities Carousel (Active)
                </label>

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  {editingActivityIndex !== null && (
                    <button type="button" className="btn-premium btn-secondary" onClick={resetActivityForm}>
                      Cancel Edit
                    </button>
                  )}
                  <button type="submit" className="btn-premium btn-save">
                    {editingActivityIndex !== null ? 'Update Card' : 'Save Card'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: GALLERY IMAGES & CUSTOMIZATION */}
      {activeTab === 'gallery' && (
        <div className="admin-tab-panel" id="panel-gallery">
          <div className="admin-form-grid">
            {/* Gallery Photos Grid Column */}
            <div className="admin-card">
              <div className="admin-card-title" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#05f0a1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                  <span>Gallery Photos ({galleryList.length})</span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn-premium btn-secondary" style={{ fontSize: '0.78rem', padding: '0.45rem 0.75rem' }} onClick={handleResetDefaultGallery}>
                    Reset Defaults
                  </button>
                  <button type="button" className="btn-premium btn-save" onClick={resetGalleryForm}>
                    + Add Photo
                  </button>
                </div>
              </div>

              {galleryList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#9ca3af' }}>
                  No gallery photos configured. Add one or click Reset Defaults.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '0.85rem' }}>
                  {galleryList.map((photo, idx) => (
                    <div
                      key={photo.id || idx}
                      style={{
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '12px',
                        padding: '0.65rem',
                        background: editingGalleryIndex === idx ? 'rgba(5, 240, 161, 0.08)' : 'rgba(255,255,255,0.02)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.55rem',
                        opacity: photo.active === false ? 0.55 : 1,
                      }}
                    >
                      <div style={{ position: 'relative', width: '100%', height: '140px', borderRadius: '8px', overflow: 'hidden', background: '#0b0c10', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <img
                          src={photo.src}
                          alt={photo.alt || 'Gallery'}
                          style={{ maxWidth: '100%', maxHeight: '100%', width: 'auto', height: 'auto', objectFit: 'contain', display: 'block' }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            top: '6px',
                            right: '6px',
                            fontSize: '0.62rem',
                            fontWeight: 700,
                            padding: '0.15rem 0.45rem',
                            borderRadius: '999px',
                            background: photo.active !== false ? 'rgba(5, 240, 161, 0.9)' : 'rgba(239, 68, 68, 0.9)',
                            color: '#000000',
                            textTransform: 'uppercase',
                          }}
                        >
                          {photo.active !== false ? 'Active' : 'Hidden'}
                        </span>
                      </div>

                      <div style={{ fontWeight: 600, fontSize: '0.82rem', color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {photo.alt || 'IEDC Moment'}
                      </div>

                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn-premium btn-secondary"
                          style={{ padding: '0.28rem 0.55rem', fontSize: '0.72rem', flex: 1 }}
                          onClick={() => handleEditGalleryPhoto(idx)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-premium btn-secondary"
                          style={{ padding: '0.28rem 0.55rem', fontSize: '0.72rem', flex: 1 }}
                          onClick={() => handleToggleGalleryActive(idx)}
                        >
                          {photo.active !== false ? 'Hide' : 'Show'}
                        </button>
                        <button
                          type="button"
                          className="btn-premium btn-danger"
                          style={{ padding: '0.28rem 0.55rem', fontSize: '0.72rem', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)' }}
                          onClick={() => handleDeleteGalleryPhoto(idx)}
                        >
                          Del
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Add/Edit Photo + Section Customization */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="admin-card">
                <div className="admin-card-title">
                  <span>{editingGalleryIndex !== null ? 'Edit Gallery Photo' : 'Add Gallery Photo'}</span>
                </div>
                <form onSubmit={handleSaveGalleryPhoto} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="gal_src">Photo (Upload or URL) *</label>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <input
                        id="gal_src"
                        type="text"
                        className="form-control"
                        placeholder="/photos/... or https://..."
                        value={galSrc}
                        onChange={(e) => setGalSrc(e.target.value)}
                      />
                      <input
                        ref={galImgInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            if (ev.target?.result) setGalSrc(String(ev.target.result));
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                      <button
                        type="button"
                        className="btn-premium btn-secondary"
                        style={{ whiteSpace: 'nowrap', padding: '0.55rem 0.9rem', fontSize: '0.8rem' }}
                        onClick={() => galImgInputRef.current?.click()}
                      >
                        Upload
                      </button>
                    </div>
                    {galSrc && (
                      <div style={{ marginTop: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <img
                          src={galSrc}
                          alt="Gallery preview"
                          style={{ maxWidth: '96px', maxHeight: '96px', width: 'auto', height: 'auto', objectFit: 'contain', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)', background: '#0b0c10' }}
                        />
                        <button
                          type="button"
                          className="btn-premium btn-secondary"
                          style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem' }}
                          onClick={() => setGalSrc('')}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="gal_alt">Caption / Label</label>
                    <input
                      id="gal_alt"
                      type="text"
                      className="form-control"
                      placeholder="e.g. Idea Fest 2026"
                      value={galAlt}
                      onChange={(e) => setGalAlt(e.target.value)}
                    />
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.9rem', color: '#e5e7eb', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={galActive}
                      onChange={(e) => setGalActive(e.target.checked)}
                      style={{ width: '16px', height: '16px', accentColor: '#05f0a1' }}
                    />
                    Show in Gallery Stream (Active)
                  </label>

                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    {editingGalleryIndex !== null && (
                      <button type="button" className="btn-premium btn-secondary" onClick={resetGalleryForm}>
                        Cancel Edit
                      </button>
                    )}
                    <button type="submit" className="btn-premium btn-save">
                      {editingGalleryIndex !== null ? 'Update Photo' : 'Save Photo'}
                    </button>
                  </div>
                </form>
              </div>

              <div className="admin-card">
                <div className="admin-card-title">
                  <span>Gallery Section Customization</span>
                </div>
                <form onSubmit={handleSaveGalleryConfig} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="gal_title">Center Heading</label>
                    <input
                      id="gal_title"
                      type="text"
                      className="form-control"
                      value={galTitle}
                      onChange={(e) => setGalTitle(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="gal_subtitle">Center Subtitle</label>
                    <input
                      id="gal_subtitle"
                      type="text"
                      className="form-control"
                      value={galSubtitle}
                      onChange={(e) => setGalSubtitle(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="gal_browse_label">Secondary Button Label</label>
                    <input
                      id="gal_browse_label"
                      type="text"
                      className="form-control"
                      value={galBrowseLabel}
                      onChange={(e) => setGalBrowseLabel(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="gal_browse_url">Secondary Button URL</label>
                    <input
                      id="gal_browse_url"
                      type="url"
                      className="form-control"
                      value={galBrowseUrl}
                      onChange={(e) => setGalBrowseUrl(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <button type="submit" className="btn-premium btn-save">
                      Save Settings
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR CODE DOWNLOAD MODAL */}
      {cropModalSrc && (
        <ImageCropModal
          src={cropModalSrc}
          aspectRatio={4 / 3}
          onCancel={() => setCropModalSrc('')}
          onApply={(croppedDataUrl) => {
            setActImage(croppedDataUrl);
            setCropModalSrc('');
            showToast('Cropped photo applied (4:3).');
          }}
        />
      )}

      {activeQrMember && (
        <div className="modal-overlay open" onClick={() => setActiveQrMember(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '380px', textAlign: 'center' }}>
            <button className="modal-close-btn" onClick={() => setActiveQrMember(null)}>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
            <h2 className="modal-name" style={{ fontSize: '1.4rem', marginBottom: '0.25rem', color: '#ffffff' }}>{activeQrMember.name}</h2>
            <div style={{ color: '#9ca3af', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              Scan QR to view profile details
            </div>
            
            <div style={{ 
              background: '#ffffff', 
              padding: '1rem', 
              borderRadius: '16px', 
              display: 'inline-block', 
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
              marginBottom: '1rem' 
            }} id="admin-qr-canvas-container">
              <QRCodeCanvas 
                value={typeof window !== 'undefined' ? `${window.location.origin}/leads#${activeQrMember.id}` : ''}
                size={200}
                bgColor="#ffffff"
                fgColor="#000000"
                level="H"
                includeMargin={true}
              />
            </div>

            {/* Target URL Preview & Copy */}
            <div style={{ 
              background: 'rgba(255, 255, 255, 0.05)', 
              border: '1px solid rgba(255, 255, 255, 0.1)', 
              borderRadius: '8px', 
              padding: '0.5rem 0.75rem', 
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              textAlign: 'left'
            }}>
              <div style={{ 
                fontSize: '0.75rem', 
                color: '#a3e635', 
                fontFamily: 'monospace', 
                overflow: 'hidden', 
                textOverflow: 'ellipsis', 
                whiteSpace: 'nowrap' 
              }}>
                {typeof window !== 'undefined' ? `${window.location.origin}/leads#${activeQrMember.id}` : ''}
              </div>
              <button 
                type="button"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#9ca3af',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center'
                }}
                title="Copy link"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    navigator.clipboard.writeText(`${window.location.origin}/leads#${activeQrMember.id}`);
                    showToast('Link copied to clipboard!');
                  }
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
              </button>
            </div>
            
            <button 
              className="btn-premium btn-save" 
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              onClick={handleDownloadQr}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Download QR Code (High Res)
            </button>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION CONTAINER */}
      <div className={`toast-notification ${toast.show ? 'show' : ''} ${toast.isError ? 'error' : ''}`} id="toastNotification">
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          width="18" 
          height="18" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke={toast.isError ? '#ef4444' : '#8de81e'} 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round"
        >
          {toast.isError ? (
            <>
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </>
          ) : (
            <>
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
              <polyline points="9 11 12 14 22 4"></polyline>
            </>
          )}
        </svg>
        <span id="toastMessage">{toast.message}</span>
      </div>
    </div>
  );
}
