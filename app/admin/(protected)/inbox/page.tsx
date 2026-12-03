"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  Mail,
  FileText,
  Eye,
  X,
  Inbox as InboxIcon,
  LayoutGrid,
  List,
  RefreshCw,
  Trash2,
  Reply,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable, type DataTableColumn } from "@/components/admin/data-table";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import {
  getContactSubmissions,
  getQuoteRequests,
  updateContactStatus,
  updateQuoteStatus,
  updateContactNotes,
  updateQuoteNotes,
  deleteContactSubmission,
  deleteQuoteRequest,
  deleteReceivedEmail,
  replyToNotification,
  getReceivedEmails,
  updateReceivedEmailRead,
} from "@/lib/actions/admin-settings";
import { formatDate, formatRelativeDate } from "@/lib/utils";
import type {
  ContactSubmission,
  QuoteRequest,
  ReceivedEmail,
  SubmissionStatus,
} from "@/types";

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: SubmissionStatus }) {
  const map: Record<SubmissionStatus, string> = {
    NEW: "bg-brand-500/10 text-brand-600 border-brand-500/20",
    IN_REVIEW: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    RESPONDED: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    CLOSED: "bg-muted text-muted-foreground border-border",
  };
  const labels: Record<SubmissionStatus, string> = {
    NEW: "New",
    IN_REVIEW: "In Review",
    RESPONDED: "Responded",
    CLOSED: "Closed",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${map[status]}`}
    >
      {labels[status]}
    </span>
  );
}

function ReplyComposer({
  id,
  type,
  recipient,
  subject,
  onSent,
}: {
  id: string;
  type: "contact" | "quote" | "email";
  recipient: string;
  subject: string;
  onSent?: () => void;
}) {
  const { toast } = useToast();
  const [body, setBody] = React.useState("");
  const [sending, setSending] = React.useState(false);

  const sendReply = async () => {
    if (!body.trim()) {
      toast({ title: "Write a reply first.", variant: "destructive" });
      return;
    }
    setSending(true);
    const result = await replyToNotification({ id, type, body });
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    if (result.success) {
      setBody("");
      onSent?.();
    }
    setSending(false);
  };

  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
      <div className="flex items-center gap-2">
        <Reply className="h-4 w-4 text-primary" />
        <p className="text-sm font-semibold">Reply to {recipient}</p>
      </div>
      <Input value={subject} readOnly className="bg-background text-xs" aria-label="Reply subject" />
      <Textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder="Write your response..."
        rows={5}
      />
      <Button onClick={sendReply} disabled={sending || !body.trim()} size="sm">
        <Reply className="mr-2 h-4 w-4" />
        {sending ? "Sending..." : "Send Reply"}
      </Button>
    </div>
  );
}

// ─── Detail sheet ─────────────────────────────────────────────────────────────

function ContactDetail({
  item,
  onClose: _onClose,
  onStatusChange,
  onDeleted,
}: {
  item: ContactSubmission;
  onClose: () => void;
  onStatusChange: (id: string, status: SubmissionStatus) => void;
  onDeleted: (id: string) => void;
}) {
  const { toast } = useToast();
  const [status, setStatus] = React.useState<SubmissionStatus>(item.status);
  const [saving, setSaving] = React.useState(false);
  const [notes, setNotes] = React.useState(item.notes ?? "");

  const handleStatusChange = async (newStatus: string) => {
    setSaving(true);
    const result = await updateContactStatus(
      item.id,
      newStatus as SubmissionStatus,
    );
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    if (result.success) {
      setStatus(newStatus as SubmissionStatus);
      onStatusChange(item.id, newStatus as SubmissionStatus);
    }
    setSaving(false);
  };

  const saveNotes = async () => {
    setSaving(true);
    const result = await updateContactNotes(item.id, notes);
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    setSaving(false);
  };

  const removeSubmission = async () => {
    if (!window.confirm("Delete this contact submission permanently?")) return;
    setSaving(true);
    const result = await deleteContactSubmission(item.id);
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    if (result.success) onDeleted(item.id);
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <StatusBadge status={status} />
        <Select
          value={status}
          onValueChange={handleStatusChange}
          disabled={saving}
        >
          <SelectTrigger className="h-8 w-36 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NEW">New</SelectItem>
            <SelectItem value="IN_REVIEW">In Review</SelectItem>
            <SelectItem value="RESPONDED">Responded</SelectItem>
            <SelectItem value="CLOSED">Closed</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto text-destructive hover:text-destructive"
          onClick={removeSubmission}
          disabled={saving}
          title="Delete contact"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <Separator />

      <dl className="space-y-3 text-sm">
        {[
          { label: "Name", value: item.name },
          { label: "Email", value: item.email },
          { label: "Phone", value: item.phone },
          { label: "Company", value: item.company },
          { label: "Subject", value: item.subject },
          { label: "Submitted", value: formatDate(item.createdAt) },
        ].map(({ label, value }) =>
          value ? (
            <div key={label} className="grid grid-cols-3 gap-2">
              <dt className="font-medium text-muted-foreground">{label}</dt>
              <dd className="col-span-2 break-words">{value}</dd>
            </div>
          ) : null,
        )}
      </dl>

      <Separator />

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Message
        </p>
        <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-4 text-sm leading-relaxed">
          {item.message}
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Internal Notes
        </p>
        <Textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Add follow-up notes for the team..."
          rows={4}
        />
        <Button size="sm" onClick={saveNotes} disabled={saving}>
          Save Notes
        </Button>
      </div>

      <ReplyComposer
        id={item.id}
        type="contact"
        recipient={item.email}
        subject={`Re: ${item.subject}`}
        onSent={() => {
          setStatus("RESPONDED");
          onStatusChange(item.id, "RESPONDED");
        }}
      />
    </div>
  );
}

function QuoteDetail({
  item,
  onClose: _onClose,
  onStatusChange,
  onDeleted,
}: {
  item: QuoteRequest;
  onClose: () => void;
  onStatusChange: (id: string, status: SubmissionStatus) => void;
  onDeleted: (id: string) => void;
}) {
  const { toast } = useToast();
  const [status, setStatus] = React.useState<SubmissionStatus>(item.status);
  const [saving, setSaving] = React.useState(false);
  const [notes, setNotes] = React.useState(item.notes ?? "");

  const handleStatusChange = async (newStatus: string) => {
    setSaving(true);
    const result = await updateQuoteStatus(
      item.id,
      newStatus as SubmissionStatus,
    );
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    if (result.success) {
      setStatus(newStatus as SubmissionStatus);
      onStatusChange(item.id, newStatus as SubmissionStatus);
    }

    setSaving(false);
  };

  const saveNotes = async () => {
    setSaving(true);
    const result = await updateQuoteNotes(item.id, notes);
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    setSaving(false);
  };

  const removeRequest = async () => {
    if (!window.confirm("Delete this quote request permanently?")) return;
    setSaving(true);
    const result = await deleteQuoteRequest(item.id);
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    if (result.success) onDeleted(item.id);
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <StatusBadge status={status} />
        <Select
          value={status}
          onValueChange={handleStatusChange}
          disabled={saving}
        >
          <SelectTrigger className="h-8 w-36 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NEW">New</SelectItem>
            <SelectItem value="IN_REVIEW">In Review</SelectItem>
            <SelectItem value="RESPONDED">Responded</SelectItem>
            <SelectItem value="CLOSED">Closed</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto text-destructive hover:text-destructive"
          onClick={removeRequest}
          disabled={saving}
          title="Delete quote"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <Separator />

      <dl className="space-y-3 text-sm">
        {[
          { label: "Name", value: item.name },
          { label: "Email", value: item.email },
          { label: "Phone", value: item.phone },
          { label: "Company", value: item.company },
          { label: "Project Type", value: item.projectType },
          { label: "Budget", value: item.budget },
          { label: "Timeline", value: item.timeline },
          { label: "Submitted", value: formatDate(item.createdAt) },
        ].map(({ label, value }) =>
          value ? (
            <div key={label} className="grid grid-cols-3 gap-2">
              <dt className="font-medium text-muted-foreground">{label}</dt>
              <dd className="col-span-2 break-words">{value}</dd>
            </div>
          ) : null,
        )}
      </dl>

      {item.services.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Services
          </p>
          <div className="flex flex-wrap gap-1.5">
            {item.services.map((s) => (
              <Badge
                key={s}
                variant="secondary"
                className="rounded-full text-xs"
              >
                {s}
              </Badge>
            ))}
          </div>

        </div>
      )}

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Internal Notes
        </p>
        <Textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Add follow-up notes for the team..."
          rows={4}
        />
        <Button size="sm" onClick={saveNotes} disabled={saving}>
          Save Notes
        </Button>
      </div>

      <Separator />

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Description
        </p>
        <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-4 text-sm leading-relaxed">
          {item.description}
        </p>
      </div>

      <ReplyComposer
        id={item.id}
        type="quote"
        recipient={item.email}
        subject={`Re: Quote request for ${item.projectType}`}
        onSent={() => {
          setStatus("RESPONDED");
          onStatusChange(item.id, "RESPONDED");
        }}
      />
    </div>
  );
}

function ReceivedEmailDetail({
  item,
  onReadChange,
  onDeleted,
}: {
  item: ReceivedEmail;
  onReadChange: (id: string, isRead: boolean) => void;
  onDeleted: (id: string) => void;
}) {
  const { toast } = useToast();
  const [saving, setSaving] = React.useState(false);

  const toggleRead = async () => {
    setSaving(true);
    const next = !item.isRead;
    const result = await updateReceivedEmailRead(item.id, next);
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    if (result.success) onReadChange(item.id, next);
    setSaving(false);
  };

  const removeEmail = async () => {
    if (!window.confirm("Delete this received email permanently?")) return;
    setSaving(true);
    const result = await deleteReceivedEmail(item.id);
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    if (result.success) onDeleted(item.id);
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <Button variant="outline" size="sm" onClick={toggleRead} disabled={saving}>
        {item.isRead ? "Mark as unread" : "Mark as read"}
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="ml-2 text-destructive hover:text-destructive"
        onClick={removeEmail}
        disabled={saving}
      >
        <Trash2 className="mr-2 h-4 w-4" />
        Delete
      </Button>
      <Separator />
      <dl className="space-y-3 text-sm">
        {[
          { label: "From", value: item.fromName ? `${item.fromName} <${item.fromEmail}>` : item.fromEmail },
          { label: "To", value: item.to.join(", ") },
          { label: "Subject", value: item.subject },
          { label: "Received", value: formatDate(item.receivedAt) },
        ].map(({ label, value }) => (
          <div key={label} className="grid grid-cols-3 gap-2">
            <dt className="font-medium text-muted-foreground">{label}</dt>
            <dd className="col-span-2 break-words">{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <Separator />
      <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-4 text-sm leading-relaxed">
        {item.text || "This email has no plain-text body."}
      </p>
      <ReplyComposer
        id={item.id}
        type="email"
        recipient={item.fromEmail}
        subject={item.subject.toLowerCase().startsWith("re:") ? item.subject : `Re: ${item.subject}`}
        onSent={() => onReadChange(item.id, true)}
      />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function InboxPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = React.useState(
    requestedTab === "quotes" || requestedTab === "emails"
      ? requestedTab
      : "contacts",
  );
  const [contacts, setContacts] = React.useState<ContactSubmission[]>([]);
  const [quotes, setQuotes] = React.useState<QuoteRequest[]>([]);
  const [emails, setEmails] = React.useState<ReceivedEmail[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selectedContact, setSelectedContact] =
    React.useState<ContactSubmission | null>(null);
  const [selectedQuote, setSelectedQuote] = React.useState<QuoteRequest | null>(
    null,
  );
  const [selectedEmail, setSelectedEmail] = React.useState<ReceivedEmail | null>(null);
  const [viewMode, setViewMode] = React.useState<"list" | "cards">("list");

  const removeContact = async (item: ContactSubmission) => {
    if (!window.confirm("Delete this contact submission permanently?")) return;
    const result = await deleteContactSubmission(item.id);
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    if (result.success) setContacts((prev) => prev.filter((c) => c.id !== item.id));
  };

  const removeQuote = async (item: QuoteRequest) => {
    if (!window.confirm("Delete this quote request permanently?")) return;
    const result = await deleteQuoteRequest(item.id);
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    if (result.success) setQuotes((prev) => prev.filter((q) => q.id !== item.id));
  };

  const removeEmail = async (item: ReceivedEmail) => {
    if (!window.confirm("Delete this received email permanently?")) return;
    const result = await deleteReceivedEmail(item.id);
    toast({
      title: result.message,
      variant: result.success ? "default" : "destructive",
    });
    if (result.success) setEmails((prev) => prev.filter((email) => email.id !== item.id));
  };

  const refreshInbox = async () => {
    setLoading(true);
    try {
      const [c, q, e] = await Promise.all([
        getContactSubmissions(),
        getQuoteRequests(),
        getReceivedEmails(),
      ]);
      setContacts(c);
      setQuotes(q);
      setEmails(e);
      toast({ title: "Inbox refreshed." });
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    refreshInbox();
  }, []);

  const contactColumns: DataTableColumn<ContactSubmission>[] = [
    {
      key: "name",
      label: "From",
      render: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    { key: "subject", label: "Subject" },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "createdAt",
      label: "Date",
      render: (row) => (
        <span className="text-sm text-muted-foreground">
          {formatRelativeDate(row.createdAt)}
        </span>
      ),
    },
  ];

  const quoteColumns: DataTableColumn<QuoteRequest>[] = [
    {
      key: "name",
      label: "From",
      render: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    { key: "projectType", label: "Project Type" },
    {
      key: "budget",
      label: "Budget",
      render: (row) => (
        <span className="text-muted-foreground">{row.budget ?? "—"}</span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "createdAt",
      label: "Date",
      render: (row) => (
        <span className="text-sm text-muted-foreground">
          {formatRelativeDate(row.createdAt)}
        </span>
      ),
    },
  ];

  const emailColumns: DataTableColumn<ReceivedEmail>[] = [
    {
      key: "fromEmail",
      label: "From",
      render: (row) => (
        <div>
          <p className="font-medium">{row.fromName ?? row.fromEmail}</p>
          <p className="text-xs text-muted-foreground">{row.fromEmail}</p>
        </div>
      ),
    },
    { key: "subject", label: "Subject" },
    {
      key: "isRead",
      label: "Status",
      render: (row) => (
        <Badge variant={row.isRead ? "secondary" : "default"}>
          {row.isRead ? "Read" : "New"}
        </Badge>
      ),
    },
    {
      key: "receivedAt",
      label: "Date",
      render: (row) => (
        <span className="text-sm text-muted-foreground">
          {formatRelativeDate(row.receivedAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Inbox</h1>
            <p className="text-sm text-muted-foreground">
              Manage website enquiries and messages received by sobal@sobaltech.com.
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={refreshInbox} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <div className="flex rounded-md border p-0.5">
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8"
                onClick={() => setViewMode("list")}
                title="List view"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "cards" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8"
                onClick={() => setViewMode("cards")}
                title="Card view"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="contacts" className="gap-1.5">
            <Mail className="h-3.5 w-3.5" />
            Contact
            {contacts.filter((c) => c.status === "NEW").length > 0 && (
              <Badge className="ml-1 h-4 rounded-full bg-brand-500 px-1.5 text-[10px] text-white">
                {contacts.filter((c) => c.status === "NEW").length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="quotes" className="gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            Quotes
            {quotes.filter((q) => q.status === "NEW").length > 0 && (
              <Badge className="ml-1 h-4 rounded-full bg-brand-500 px-1.5 text-[10px] text-white">
                {quotes.filter((q) => q.status === "NEW").length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="emails" className="gap-1.5">
            <InboxIcon className="h-3.5 w-3.5" />
            Email
            {emails.filter((email) => !email.isRead).length > 0 && (
              <Badge className="ml-1 h-4 rounded-full bg-brand-500 px-1.5 text-[10px] text-white">
                {emails.filter((email) => !email.isRead).length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="mt-4">
          {viewMode === "list" ? (
            <DataTable
              columns={contactColumns}
              data={contacts}
              isLoading={loading}
              emptyMessage="No contact submissions yet."
              actions={{
                onDelete: removeContact,
                extraActions: [
                  {
                    label: "View Details",
                    icon: Eye,
                    onClick: (row) => setSelectedContact(row),
                  },
                ],
              }}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {contacts.map((item) => (
                <Card key={item.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">{item.subject}</CardTitle>
                        <p className="mt-1 truncate text-sm text-muted-foreground">
                          {item.name} · {item.email}
                        </p>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="line-clamp-3 text-sm text-muted-foreground">{item.message}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {formatRelativeDate(item.createdAt)}
                      </span>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => setSelectedContact(item)}>
                          <Eye className="mr-2 h-4 w-4" /> View
                        </Button>
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => removeContact(item)} title="Delete contact">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="emails" className="mt-4">
          {viewMode === "list" ? (
            <DataTable
              columns={emailColumns}
              data={emails}
              isLoading={loading}
              emptyMessage="No received emails found."
              actions={{
                onDelete: removeEmail,
                extraActions: [
                  {
                    label: "View Email",
                    icon: Eye,
                    onClick: (row) => setSelectedEmail(row),
                  },
                ],
              }}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {emails.map((item) => (
                <Card key={item.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">{item.subject}</CardTitle>
                        <p className="mt-1 truncate text-sm text-muted-foreground">
                          {item.fromName ?? item.fromEmail}
                        </p>
                      </div>
                      <Badge variant={item.isRead ? "secondary" : "default"}>
                        {item.isRead ? "Read" : "New"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="line-clamp-3 text-sm text-muted-foreground">
                      {item.text || "This email has no plain-text body."}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {formatRelativeDate(item.receivedAt)}
                      </span>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => setSelectedEmail(item)}>
                          <Eye className="mr-2 h-4 w-4" /> View
                        </Button>
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => removeEmail(item)} title="Delete email">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="quotes" className="mt-4">
          {viewMode === "list" ? (
            <DataTable
              columns={quoteColumns}
              data={quotes}
              isLoading={loading}
              emptyMessage="No quote requests yet."
              actions={{
                onDelete: removeQuote,
                extraActions: [
                  {
                    label: "View Details",
                    icon: Eye,
                    onClick: (row) => setSelectedQuote(row),
                  },
                ],
              }}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {quotes.map((item) => (
                <Card key={item.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">{item.projectType}</CardTitle>
                        <p className="mt-1 truncate text-sm text-muted-foreground">
                          {item.name} · {item.email}
                        </p>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {item.services.slice(0, 3).map((service) => (
                        <Badge key={service} variant="secondary" className="rounded-full text-xs">{service}</Badge>
                      ))}
                    </div>
                    <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {item.budget ?? "Budget not specified"} · {formatRelativeDate(item.createdAt)}
                      </span>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => setSelectedQuote(item)}>
                          <Eye className="mr-2 h-4 w-4" /> View
                        </Button>
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => removeQuote(item)} title="Delete quote">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Contact detail sheet */}
      <Sheet
        open={!!selectedContact}
        onOpenChange={(o) => !o && setSelectedContact(null)}
      >
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="flex flex-row items-center justify-between">
            <SheetTitle>Contact Submission</SheetTitle>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <X className="h-4 w-4" />
              </Button>
            </SheetClose>
          </SheetHeader>
          <div className="mt-6">
            {selectedContact && (
              <ContactDetail
                item={selectedContact}
                onClose={() => setSelectedContact(null)}
                onDeleted={(id) => {
                  setContacts((prev) => prev.filter((contact) => contact.id !== id));
                  setSelectedContact(null);
                }}
                onStatusChange={(id, status) => {
                  setContacts((prev) =>
                    prev.map((c) => (c.id === id ? { ...c, status } : c)),
                  );
                  if (selectedContact?.id === id) {
                    setSelectedContact((prev) =>
                      prev ? { ...prev, status } : null,
                    );
                  }
                }}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet
        open={!!selectedEmail}
        onOpenChange={(o) => !o && setSelectedEmail(null)}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader className="flex flex-row items-center justify-between">
            <SheetTitle>Received Email</SheetTitle>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <X className="h-4 w-4" />
              </Button>
            </SheetClose>
          </SheetHeader>
          <div className="mt-6">
            {selectedEmail && (
              <ReceivedEmailDetail
                item={selectedEmail}
                onDeleted={(id) => {
                  setEmails((prev) => prev.filter((email) => email.id !== id));
                  setSelectedEmail(null);
                }}
                onReadChange={(id, isRead) => {
                  setEmails((prev) =>
                    prev.map((email) => (email.id === id ? { ...email, isRead } : email)),
                  );
                  setSelectedEmail((prev) => (prev ? { ...prev, isRead } : null));
                }}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Quote detail sheet */}
      <Sheet
        open={!!selectedQuote}
        onOpenChange={(o) => !o && setSelectedQuote(null)}
      >
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="flex flex-row items-center justify-between">
            <SheetTitle>Quote Request</SheetTitle>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <X className="h-4 w-4" />
              </Button>
            </SheetClose>
          </SheetHeader>
          <div className="mt-6">
            {selectedQuote && (
              <QuoteDetail
                item={selectedQuote}
                onClose={() => setSelectedQuote(null)}
                onDeleted={(id) => {
                  setQuotes((prev) => prev.filter((quote) => quote.id !== id));
                  setSelectedQuote(null);
                }}
                onStatusChange={(id, status) => {
                  setQuotes((prev) =>
                    prev.map((q) => (q.id === id ? { ...q, status } : q)),
                  );
                  if (selectedQuote?.id === id) {
                    setSelectedQuote((prev) =>
                      prev ? { ...prev, status } : null,
                    );
                  }
                }}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
