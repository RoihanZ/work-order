// src/app/work-orders/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";

type Role = "requester" | "technician" | "admin";
type WorkOrderStatus = "open" | "in_progress" | "resolved" | "closed";

interface WorkOrderItem {
  id: string;
  title: string;
  description: string;
  status: WorkOrderStatus;
  requesterId: string;
  assigneeId: string | null;
  createdAt: string;
  updatedAt: string;
}

const PRESET_TOKENS: { label: string; token: string; roleHint: string }[] = [
  { label: "Requester 1 (Rina)", token: "tok_req_1", roleHint: "requester" },
  { label: "Requester 2 (Budi)", token: "tok_req_2", roleHint: "requester" },
  { label: "Technician 1 (Tono)", token: "tok_tech_1", roleHint: "technician" },
  { label: "Admin 1 (Maya)", token: "tok_admin_1", roleHint: "admin" },
  { label: "Invalid Token (Test 401)", token: "tok_invalid", roleHint: "none" },
];

export default function WorkOrdersPage() {
  const [token, setToken] = useState<string>("tok_req_1");
  const [orders, setOrders] = useState<WorkOrderItem[]>([]);
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [assigneeId, setAssigneeId] = useState<string>("usr_tech_1");
  const [feedback, setFeedback] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const authHeaders = useCallback((): HeadersInit => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token.trim()) {
      headers.Authorization = `Bearer ${token.trim()}`;
    }
    return headers;
  }, [token]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/work-orders", {
        headers: authHeaders(),
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setOrders([]);
        setErrorMsg(`HTTP ${res.status}: ${data.error ?? "Request failed"}`);
        return;
      }
      setOrders(data.items ?? []);
    } catch {
      setErrorMsg("Failed to reach work-order API.");
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setFeedback("");

    const res = await fetch("/api/work-orders", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ title, description }),
    });
    const data = await res.json();

    if (!res.ok) {
      setErrorMsg(`HTTP ${res.status}: ${data.error ?? "Failed to create"}`);
      return;
    }

    setTitle("");
    setDescription("");
    setFeedback(
      `Created work order ${data.item.id} (status: ${data.item.status}).`,
    );
    await loadOrders();
  }

  async function handleAssign(orderId: string) {
    setErrorMsg("");
    setFeedback("");

    const res = await fetch(`/api/work-orders/${orderId}/assign`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({ assigneeId }),
    });
    const data = await res.json();

    if (!res.ok) {
      setErrorMsg(`HTTP ${res.status}: ${data.error ?? "Failed to assign"}`);
      return;
    }

    setFeedback(`Assigned ${assigneeId} to ${orderId}.`);
    await loadOrders();
  }

  async function handleStatusChange(
    orderId: string,
    nextStatus: WorkOrderStatus,
  ) {
    setErrorMsg("");
    setFeedback("");

    const res = await fetch(`/api/work-orders/${orderId}/status`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();

    if (!res.ok) {
      setErrorMsg(
        `HTTP ${res.status}: ${data.error ?? "Failed to update status"}`,
      );
      return;
    }

    setFeedback(`Updated ${orderId} status to ${data.item.status}.`);
    await loadOrders();
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Work Order Management</h1>
        <p className="text-sm text-neutral-600">
          SQLite persistence, state transitions (open → in_progress → resolved →
          closed), and role policy checks.
        </p>
      </header>

      <section className="rounded border p-4 space-y-3">
        <h2 className="font-semibold">
          Active Bearer Token (Auth & Role Simulation)
        </h2>
        <div className="flex flex-wrap gap-2">
          {PRESET_TOKENS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setToken(preset.token)}
              className={`rounded border px-3 py-1 text-sm ${
                token === preset.token
                  ? "bg-black text-white"
                  : "bg-white text-black"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Bearer token (leave empty to test 401)"
            className="w-full rounded border px-3 py-1.5 text-sm"
          />
          <button
            type="button"
            onClick={() => void loadOrders()}
            className="rounded border px-3 py-1.5 text-sm font-medium"
          >
            Refresh
          </button>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="rounded border border-red-400 bg-red-50 p-3 text-sm text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {feedback && (
        <div className="rounded border border-emerald-400 bg-emerald-50 p-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      <section className="rounded border p-4 space-y-3">
        <h2 className="font-semibold">Create Work Order</h2>
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Issue title (e.g., AC not cooling in Lab 1)"
            className="w-full rounded border px-3 py-1.5 text-sm"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed description of the issue"
            rows={2}
            className="w-full rounded border px-3 py-1.5 text-sm"
          />
          <button
            type="submit"
            className="rounded bg-black px-4 py-1.5 text-sm font-medium text-white"
          >
            Submit Work Order
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Work Orders</h2>
          {loading && (
            <span className="text-xs text-neutral-500">Loading...</span>
          )}
        </div>

        {orders.length === 0 ? (
          <p className="rounded border p-4 text-sm text-neutral-500">
            No work orders visible for the current token/role.
          </p>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <article key={order.id} className="rounded border p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{order.title}</h3>
                    <p className="text-sm text-neutral-600">
                      {order.description}
                    </p>
                  </div>
                  <span className="rounded bg-neutral-100 px-2.5 py-1 text-xs font-medium">
                    {order.status}
                  </span>
                </div>

                <div className="text-xs text-neutral-500 flex flex-wrap gap-4">
                  <span>ID: {order.id}</span>
                  <span>Requester: {order.requesterId}</span>
                  <span>Assignee: {order.assigneeId ?? "unassigned"}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="rounded border px-2 py-1 text-xs"
                  >
                    <option value="usr_tech_1">usr_tech_1 (Tono)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleAssign(order.id)}
                    className="rounded border px-2.5 py-1 text-xs"
                  >
                    Assign Tech (Admin)
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void handleStatusChange(order.id, "in_progress")
                    }
                    className="rounded border px-2.5 py-1 text-xs"
                  >
                    → in_progress
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleStatusChange(order.id, "resolved")
                    }
                    className="rounded border px-2.5 py-1 text-xs"
                  >
                    → resolved
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(order.id, "closed")}
                    className="rounded border px-2.5 py-1 text-xs"
                  >
                    → closed (Admin)
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
