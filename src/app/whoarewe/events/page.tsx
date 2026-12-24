"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  createEvent,
  deleteEvent,
  listAllEvents,
  updateEvent,
  verifyAdminSession,
  type EventRecord
} from "@/lib/crud";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  ShieldAlert,
  Save,
  UploadCloud,
  Loader2,
  ExternalLink,
  Users
} from "lucide-react";
import { HoldToConfirmButton } from "@/components/ui/microinteractions";

interface EventFormState
{
  title: string;
  isoDate: string;
  time: string;
  venue: string;
  description: string;
  category: string;
  type: string;
  image_url: string;
  registration_live: boolean;
  is_visible: boolean;
  is_paid: boolean;
  ticket_price: number;
  razorpay_link: string;
  whatsapp_group_link: string;
  is_team_event: boolean;
  max_team_size: number;
}

const MONTH_NAMES =
[
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

function formatSpecifiedDate(isoDate: string): string
{
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match)
  {
    return isoDate;
  }
  const year = match[1];
  const monthIdx = Number.parseInt(match[2], 10) - 1;
  const day = Number.parseInt(match[3], 10);
  const monthName = MONTH_NAMES[monthIdx] ?? MONTH_NAMES[0];
  return `${day} ${monthName} ${year}`;
}

function toIsoDateInput(rawDate: string): string
{
  if (!rawDate)
  {
    return "";
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate.trim()))
  {
    return rawDate.trim();
  }

  const cleaned = rawDate.replace(/(\d+)(st|nd|rd|th)/gi, "$1").trim();
  const parsed = new Date(cleaned);
  if (Number.isNaN(parsed.getTime()))
  {
    return "";
  }

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const DEFAULT_FORM_STATE: EventFormState =
{
  title: "",
  isoDate: "",
  time: "TBA",
  venue: "MUJ Campus",
  description: "",
  category: "General",
  type: "normal",
  image_url: "",
  registration_live: false,
  is_visible: true,
  is_paid: false,
  ticket_price: 0,
  razorpay_link: "",
  whatsapp_group_link: "",
  is_team_event: false,
  max_team_size: 4
};

export default function AdminEventsPage()
{
  const supabase = useMemo(() => createClient(), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<EventFormState>(DEFAULT_FORM_STATE);

  const fetchEvents = useCallback(async () =>
  {
    setLoading(true);
    const data = await listAllEvents(supabase);
    setEvents(data);
    setLoading(false);
  }, [supabase]);

  useEffect(() =>
  {
    const verifyAdminAccess = async () =>
    {
      setCheckingAuth(true);
      try
      {
        const { email, isAdmin } = await verifyAdminSession(supabase, "events");
        setAdminEmail(email);
        if (isAdmin)
        {
          setIsAuthorized(true);
          await fetchEvents();
        }
        else
        {
          setIsAuthorized(false);
        }
      }
      catch
      {
        setIsAuthorized(false);
      }
      finally
      {
        setCheckingAuth(false);
      }
    };
    verifyAdminAccess();
  }, [supabase, fetchEvents]);

  const uploadImage = async (e: React.ChangeEvent<HTMLInputElement>) =>
  {
    const file = e.target.files?.[0];
    if (!file)
    {
      return;
    }

    setImageUploading(true);
    const uploadData = new FormData();
    uploadData.append("file", file);

    try
    {
      const response = await fetch("/api/upload",
      {
        method: "POST",
        body: uploadData,
      });

      const data = await response.json();
      if (!response.ok)
      {
        throw new Error(data.error || "Upload failed");
      }

      if (data.url)
      {
        setFormData((prev) => ({ ...prev, image_url: data.url }));
      }
    }
    catch (error)
    {
      const message = error instanceof Error ? error.message : "Upload failed.";
      setSaveError(message);
    }
    finally
    {
      setImageUploading(false);
    }
  };

  const handleOpenModal = (event: EventRecord | null = null) =>
  {
    setSaveError(null);
    if (event)
    {
      setEditingId(event.id);
      setFormData(
      {
        title: event.title,
        isoDate: toIsoDateInput(event.date),
        time: event.time || "TBA",
        venue: event.venue || "MUJ Campus",
        description: event.description,
        category: event.category || "General",
        type: event.type || "normal",
        image_url: event.image_url || event.image || "",
        registration_live: Boolean(event.registration_live),
        is_visible: event.is_visible !== false,
        is_paid: Boolean(event.is_paid),
        ticket_price: event.ticket_price ?? 0,
        razorpay_link: event.razorpay_link || "",
        whatsapp_group_link: event.whatsapp_group_link || "",
        is_team_event: Boolean(event.is_team_event),
        max_team_size: event.max_team_size ?? 4
      });
    }
    else
    {
      setEditingId(null);
      setFormData(DEFAULT_FORM_STATE);
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) =>
  {
    e.preventDefault();
    setSaveError(null);

    if (!formData.isoDate)
    {
      setSaveError("Please select a valid event date.");
      return;
    }

    if (formData.is_paid)
    {
      if (formData.ticket_price <= 0)
      {
        setSaveError("Ticket price must be greater than 0 for paid events.");
        return;
      }
      if (!formData.razorpay_link.trim())
      {
        setSaveError("Razorpay payment link is required for paid events.");
        return;
      }
    }

    setLoading(true);

    const payload =
    {
      title: formData.title.trim(),
      date: formatSpecifiedDate(formData.isoDate),
      time: formData.time.trim() || "TBA",
      venue: formData.venue.trim() || "MUJ Campus",
      description: formData.description.trim(),
      category: formData.category,
      type: formData.type,
      image_url: formData.image_url.trim() || null,
      registration_live: formData.registration_live,
      is_visible: formData.is_visible,
      is_paid: formData.is_paid,
      ticket_price: formData.is_paid ? Math.max(0, Math.round(formData.ticket_price)) : 0,
      razorpay_link: formData.is_paid ? formData.razorpay_link.trim() : null,
      whatsapp_group_link: formData.whatsapp_group_link.trim() || null,
      is_team_event: formData.is_team_event,
      max_team_size: formData.is_team_event ? Math.min(20, Math.max(2, formData.max_team_size)) : 1
    };

    const { error } = editingId
      ? await updateEvent(supabase, editingId, payload)
      : await createEvent(supabase, payload);

    if (error)
    {
      setSaveError(error);
      setLoading(false);
      return;
    }

    await fetchEvents();
    setIsModalOpen(false);
    setLoading(false);
  };

  const handleDelete = async (id: string) =>
  {
    setLoading(true);
    await deleteEvent(supabase, id);
    await fetchEvents();
    setLoading(false);
  };

  if (checkingAuth)
  {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-xs font-mono text-zinc-500">
        Loading...
      </div>
    );
  }

  if (!isAuthorized)
  {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center p-4">
        <ShieldAlert className="w-10 h-10 text-rose-500 mb-3" />
        <h1 className="text-lg font-semibold text-white mb-1">Access Denied</h1>
        <p className="text-zinc-400 text-center max-w-md text-xs font-mono">
          {adminEmail ?? "unknown"} is not authorized.
        </p>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-8 text-slate-200">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Events</h1>
            <p className="text-xs text-zinc-400 mt-0.5">Manage event posters, dates, pricing, and registration status.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/whoarewe/registeration"
              className="flex items-center gap-2 border border-zinc-800 bg-[#12141b] text-zinc-200 px-3.5 py-2 rounded-lg text-xs font-mono hover:border-zinc-600 transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-[#ff7900]" />
              <span>Registrations</span>
            </Link>
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="flex items-center gap-1.5 bg-[#ff7900] text-black px-4 py-2 rounded-lg text-xs font-bold hover:bg-[#ff8f2b] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Event
            </button>
          </div>
        </div>

        <div className="bg-[#12141b] rounded-xl border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900 text-zinc-400 font-mono text-xs uppercase border-b border-zinc-800">
                <tr>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Event Title</th>
                  <th className="px-6 py-4">Date &amp; Venue</th>
                  <th className="px-6 py-4">Pricing &amp; Mode</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-zinc-800/20 transition-colors">
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          event.registration_live
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                            : "bg-zinc-800 text-zinc-400 border border-zinc-700"
                        }`}
                      >
                        {event.registration_live ? "Open" : "Closed"}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-white">{event.title}</td>
                    <td className="px-6 py-4 text-zinc-400 font-mono text-xs">
                      <div>{event.date}</div>
                      <div className="text-zinc-500">{event.venue || "MUJ Campus"}</div>
                    </td>
                    <td className="px-6 py-4 text-xs font-mono">
                      <div className={event.is_paid ? "text-[#ff7900]" : "text-zinc-300"}>
                        {event.is_paid ? `Paid (${event.ticket_price ?? 0} INR)` : "Free"}
                      </div>
                      <div className="text-zinc-500">
                        {event.is_team_event ? `Team (max ${event.max_team_size ?? 4})` : "Individual"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end items-center gap-3">
                        <Link
                          href={`/events/forms?eventId=${event.id}`}
                          title="Open registration form"
                          className="text-zinc-400 hover:text-white transition-colors p-1"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/whoarewe/registeration?eventId=${event.id}`}
                          title="View registrations"
                          className="text-zinc-400 hover:text-[#ff7900] transition-colors p-1"
                        >
                          <Users className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleOpenModal(event)}
                          className="text-zinc-400 hover:text-[#ff7900] transition-colors p-1 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <HoldToConfirmButton
                          onConfirm={() => handleDelete(event.id)}
                          holdLabel="Hold to Delete"
                          title="Hold to delete event"
                          className="text-zinc-400 hover:text-rose-500 transition-colors p-1.5 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </HoldToConfirmButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161922] w-full max-w-2xl rounded-2xl border border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
              <h2 className="text-xl font-bold text-white">
                {editingId ? "Edit Event" : "Create New Event"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
              {saveError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                  {saveError}
                </div>
              )}

              <div className="p-4 bg-zinc-900/50 border border-zinc-700 border-dashed rounded-xl flex flex-col items-center justify-center gap-3">
                {formData.image_url ? (
                  <div className="relative w-full aspect-video rounded-lg overflow-hidden border border-zinc-800">
                    <img src={formData.image_url} alt="Preview" className="w-full h-full object-contain bg-black" />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, image_url: "" })}
                      className="absolute top-2 right-2 bg-rose-500 text-white p-1.5 rounded-md hover:bg-rose-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <UploadCloud className="w-8 h-8 text-zinc-400" />
                    <label className="cursor-pointer bg-[#ff7900] text-black px-4 py-2 rounded-lg font-bold hover:bg-white transition-colors flex items-center gap-2">
                      {imageUploading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Uploading...
                        </>
                      ) : (
                        "Upload Event Poster"
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={uploadImage}
                        className="hidden"
                        disabled={imageUploading}
                      />
                    </label>
                    <p className="text-xs text-zinc-500">Uploads to Cloudinary</p>
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    Title
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full bg-black border border-zinc-700 rounded-lg px-4 py-2 text-white focus:border-[#ff7900] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    Date (DD Month YYYY)
                  </label>
                  <input
                    required
                    type="date"
                    value={formData.isoDate}
                    onChange={(e) => setFormData({ ...formData, isoDate: e.target.value })}
                    className="w-full bg-black border border-zinc-700 rounded-lg px-4 py-2 text-white focus:border-[#ff7900] focus:outline-none"
                  />
                  {formData.isoDate && (
                    <p className="text-[11px] font-mono text-zinc-500">
                      Stored as: {formatSpecifiedDate(formData.isoDate)}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    Venue
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. AB1, Sharda Pai Auditorium"
                    value={formData.venue}
                    onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                    className="w-full bg-black border border-zinc-700 rounded-lg px-4 py-2 text-white focus:border-[#ff7900] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    Time
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 5:00 PM IST"
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    className="w-full bg-black border border-zinc-700 rounded-lg px-4 py-2 text-white focus:border-[#ff7900] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-black border border-zinc-700 rounded-lg px-4 py-2 text-white focus:border-[#ff7900] focus:outline-none"
                  >
                    <option value="General">General</option>
                    <option value="Workshop">Workshop</option>
                    <option value="CTF">CTF</option>
                    <option value="Hackathon">Hackathon</option>
                    <option value="Competition">Competition</option>
                    <option value="Seminar">Seminar</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    Format Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full bg-black border border-zinc-700 rounded-lg px-4 py-2 text-white focus:border-[#ff7900] focus:outline-none"
                  >
                    <option value="normal">Normal Event</option>
                    <option value="competition">Competition</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-black border border-zinc-700 rounded-lg px-4 py-2 text-white focus:border-[#ff7900] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  WhatsApp Group Link (Shown Automatically After Free Registration)
                </label>
                <input
                  type="url"
                  value={formData.whatsapp_group_link}
                  onChange={(e) => setFormData({ ...formData, whatsapp_group_link: e.target.value })}
                  placeholder="https://chat.whatsapp.com/..."
                  className="w-full bg-black border border-zinc-700 rounded-lg px-4 py-2 text-white focus:border-[#ff7900] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <label className="flex items-center gap-3 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer hover:border-zinc-700">
                  <input
                    type="checkbox"
                    checked={formData.is_paid}
                    onChange={(e) => setFormData({ ...formData, is_paid: e.target.checked })}
                    className="w-4 h-4 accent-[#ff7900]"
                  />
                  <span className="text-sm font-medium text-white">Paid Event (Razorpay + UTR)</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer hover:border-zinc-700">
                  <input
                    type="checkbox"
                    checked={formData.is_team_event}
                    onChange={(e) => setFormData({ ...formData, is_team_event: e.target.checked })}
                    className="w-4 h-4 accent-[#ff7900]"
                  />
                  <span className="text-sm font-medium text-white">Team Event</span>
                </label>
              </div>

              {formData.is_paid && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-[#ff7900]/30 bg-black/50">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                      Fee (INR)
                    </label>
                    <input
                      required
                      type="number"
                      min={1}
                      value={formData.ticket_price || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, ticket_price: Number(e.target.value) || 0 })
                      }
                      placeholder="e.g. 199"
                      className="w-full bg-black border border-zinc-700 rounded-lg px-4 py-2 text-white focus:border-[#ff7900] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                      Razorpay Payment Link
                    </label>
                    <input
                      required
                      type="url"
                      value={formData.razorpay_link}
                      onChange={(e) => setFormData({ ...formData, razorpay_link: e.target.value })}
                      placeholder="https://rzp.io/l/..."
                      className="w-full bg-black border border-zinc-700 rounded-lg px-4 py-2 text-white focus:border-[#ff7900] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {formData.is_team_event && (
                <div className="p-4 rounded-xl border border-zinc-700 bg-black/50 space-y-1.5">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    Max Team Size (Leader + Teammates)
                  </label>
                  <input
                    required
                    type="number"
                    min={2}
                    max={20}
                    value={formData.max_team_size}
                    onChange={(e) =>
                      setFormData({ ...formData, max_team_size: Number(e.target.value) || 2 })
                    }
                    className="w-full sm:w-48 bg-black border border-zinc-700 rounded-lg px-4 py-2 text-white focus:border-[#ff7900] focus:outline-none"
                  />
                  <p className="text-[11px] text-zinc-500">
                    For paid team events, only the team leader submits Razorpay payment and receives an invite link for teammates.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 pt-1">
                <label className="flex items-center gap-3 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer hover:border-zinc-700">
                  <input
                    type="checkbox"
                    checked={formData.registration_live}
                    onChange={(e) => setFormData({ ...formData, registration_live: e.target.checked })}
                    className="w-4 h-4 accent-[#ff7900]"
                  />
                  <span className="text-sm font-medium text-white">Registrations Open</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer hover:border-zinc-700">
                  <input
                    type="checkbox"
                    checked={formData.is_visible}
                    onChange={(e) => setFormData({ ...formData, is_visible: e.target.checked })}
                    className="w-4 h-4 accent-[#ff7900]"
                  />
                  <span className="text-sm font-medium text-white">Publicly Visible</span>
                </label>
              </div>

              <div className="pt-6 border-t border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl font-bold text-zinc-300 hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 bg-[#ff7900] text-black rounded-xl font-bold hover:bg-white transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {loading ? "Saving..." : (
                    <>
                      <Save className="w-4 h-4" /> Save Event
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
