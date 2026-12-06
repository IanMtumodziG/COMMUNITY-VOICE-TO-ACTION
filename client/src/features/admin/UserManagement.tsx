import { useState, useEffect, useCallback } from "react";
import { api } from "../../lib/api";
import type { User, Community, PaginatedResponse } from "../../types";
import "../../admin.css";

const ROLE_OPTIONS = [
  { value: "moderator", label: "Moderator" },
  { value: "institutional_staff", label: "Institutional Staff" },
  { value: "admin", label: "Administrator" },
];

const ROLE_LABELS: Record<string, string> = {
  resident: "Resident",
  moderator: "Moderator",
  institutional_staff: "Institutional Staff",
  admin: "Administrator",
};

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [communities, setCommunities] = useState<Community[]>([]);

  // Create form
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [formRole, setFormRole] = useState("moderator");
  const [formCommunity, setFormCommunity] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editRole, setEditRole] = useState("");
  const [editCommunity, setEditCommunity] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get<Community[]>("/communities").then(setCommunities).catch(() => {});
  }, []);

  const fetchUsers = useCallback(() => {
    setLoading(true);
    api
      .get<PaginatedResponse<User>>(`/admin/users?page=${page}`)
      .then((res) => {
        setUsers(res.data);
        setLastPage(res.last_page);
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setFormError("");
    setFormSuccess("");

    try {
      await api.post<{ message: string; user: User }>("/admin/users", {
        name: formName,
        email: formEmail,
        password: formPassword,
        role: formRole,
        community_id: formCommunity ? Number(formCommunity) : null,
        phone: formPhone || null,
      });
      setFormSuccess("Account created successfully.");
      setFormName("");
      setFormEmail("");
      setFormPassword("");
      setFormRole("moderator");
      setFormCommunity("");
      setFormPhone("");
      fetchUsers();
    } catch (err: unknown) {
      if (typeof err === "object" && err !== null && "message" in err) {
        setFormError((err as { message: string }).message);
      } else {
        setFormError("Failed to create account.");
      }
    } finally {
      setCreating(false);
    }
  }

  function startEdit(user: User) {
    setEditingId(user.id);
    setEditRole(user.role);
    setEditCommunity(user.community_id ? String(user.community_id) : "");
  }

  async function saveEdit(userId: number) {
    setSaving(true);
    try {
      const res = await api.put<{ user: User }>(`/admin/users/${userId}`, {
        role: editRole,
        community_id: editCommunity ? Number(editCommunity) : null,
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
      setEditingId(null);
    } catch {
      /* keep editing */
    } finally {
      setSaving(false);
    }
  }

  const roleCounts = {
    total: total,
    admin: users.filter((u) => u.role === "admin").length,
    moderator: users.filter((u) => u.role === "moderator").length,
    staff: users.filter((u) => u.role === "institutional_staff").length,
    resident: users.filter((u) => u.role === "resident").length,
  };

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h2>User Management</h2>
          <p className="admin-sub">Manage staff accounts and role assignments. {total} users registered.</p>
        </div>
        <button className="admin-create-btn" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Cancel" : "+ Create Staff Account"}
        </button>
      </div>

      {/* Role summary */}
      <div className="admin-role-summary">
        <div className="admin-role-chip">
          <span className="admin-role-count">{roleCounts.admin}</span> Admins
        </div>
        <div className="admin-role-chip">
          <span className="admin-role-count">{roleCounts.moderator}</span> Moderators
        </div>
        <div className="admin-role-chip">
          <span className="admin-role-count">{roleCounts.staff}</span> Institutional Staff
        </div>
        <div className="admin-role-chip">
          <span className="admin-role-count">{roleCounts.resident}</span> Residents
        </div>
      </div>

      {/* Create staff form */}
      {showForm && (
        <div className="admin-form-card">
          <h3>Create Staff Account</h3>
          <p className="admin-form-note">
            Only moderator, institutional staff and administrator accounts can be created here. Residents register through the public registration page.
          </p>
          {formError && <p className="admin-form-error">{formError}</p>}
          {formSuccess && <p className="admin-form-success">{formSuccess}</p>}
          <form className="admin-form" onSubmit={handleCreate}>
            <div className="admin-form-grid">
              <label>
                Full name
                <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} required placeholder="e.g. Jane Phiri" />
              </label>
              <label>
                Email address
                <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} required placeholder="e.g. jane@institution.mw" />
              </label>
              <label>
                Password
                <input type="password" value={formPassword} onChange={(e) => setFormPassword(e.target.value)} required minLength={8} placeholder="Minimum 8 characters" />
              </label>
              <label>
                Role
                <select value={formRole} onChange={(e) => setFormRole(e.target.value)} required>
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Community {formRole === "institutional_staff" && <span className="admin-required">(required for staff)</span>}
                <select value={formCommunity} onChange={(e) => setFormCommunity(e.target.value)}>
                  <option value="">— No community —</option>
                  {communities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}, {c.city}</option>
                  ))}
                </select>
              </label>
              <label>
                Phone (optional)
                <input type="text" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} placeholder="e.g. +265 999 123456" />
              </label>
            </div>
            <div className="admin-form-actions">
              <button type="submit" disabled={creating}>
                {creating ? "Creating..." : "Create Account"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Users table */}
      {loading ? (
        <div className="admin-loading">Loading users...</div>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Community</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="admin-name-cell">{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      {editingId === u.id ? (
                        <select value={editRole} onChange={(e) => setEditRole(e.target.value)} className="admin-inline-select">
                          <option value="resident">Resident</option>
                          {ROLE_OPTIONS.map((r) => (
                            <option key={r.value} value={r.value}>{r.label}</option>
                          ))}
                        </select>
                      ) : (
                        <span className={`admin-role-badge ${u.role}`}>{ROLE_LABELS[u.role] || u.role}</span>
                      )}
                    </td>
                    <td>
                      {editingId === u.id ? (
                        <select value={editCommunity} onChange={(e) => setEditCommunity(e.target.value)} className="admin-inline-select">
                          <option value="">— None —</option>
                          {communities.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      ) : (
                        u.community ? `${u.community.name}, ${u.community.city}` : "—"
                      )}
                    </td>
                    <td className="admin-date-cell">
                      {u.created_at
                        ? new Date(u.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
                        : "—"}
                    </td>
                    <td>
                      {editingId === u.id ? (
                        <div className="admin-edit-actions">
                          <button className="admin-save-btn" disabled={saving} onClick={() => saveEdit(u.id)}>
                            {saving ? "..." : "Save"}
                          </button>
                          <button className="admin-cancel-btn" onClick={() => setEditingId(null)}>Cancel</button>
                        </div>
                      ) : (
                        <button className="admin-edit-btn" onClick={() => startEdit(u)}>Edit</button>
                      )}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", color: "var(--gray-400)", padding: "2rem" }}>
                      No users found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {lastPage > 1 && (
            <div className="admin-pagination">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="admin-page-info">Page {page} of {lastPage}</span>
              <button disabled={page >= lastPage} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
