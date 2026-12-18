"use client";

// The reader's name, plus backups. The library lives only in this browser,
// so a backup file is the way to keep it safe or move it elsewhere.

import { useRef, useState, type FormEvent } from "react";
import { Download, Upload } from "lucide-react";
import Kicker from "@/components/Kicker";
import { Button, ConfirmButton, Field, PageHeader, inputClass } from "@/components/ui";
import { useLibrary } from "@/lib/LibraryContext";
import { fromBackup, toBackup } from "@/lib/storage";
import { EMPTY_LIBRARY, type LibraryState } from "@/lib/types";

export default function SettingsPage() {
  const library = useLibrary();
  const { profile, books, quotes, learnings, isLoaded, updateProfile, replaceLibrary } = library;
  const [pending, setPending] = useState<{ state: LibraryState; fileName: string }>();
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string }>();
  const fileInput = useRef<HTMLInputElement>(null);

  const download = () => {
    const blob = new Blob([toBackup({ books, quotes, learnings, profile })], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const d = new Date();
    a.href = url;
    a.download = `afterthebook-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const chooseFile = async (file: File | undefined) => {
    setMessage(undefined);
    if (!file) return;
    try {
      setPending({ state: fromBackup(await file.text()), fileName: file.name });
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "That file couldn't be read." });
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  return (
    <div className="atb-fade">
      <PageHeader kicker="Settings" title="Your room" />

      <section className="mt-10">
        {isLoaded && <NameForm initial={profile.name ?? ""} onSave={(name) => updateProfile({ name })} />}
      </section>

      <div className="rule mt-12" aria-hidden="true" />

      <section className="mt-12">
        <Kicker>Keeping it safe</Kicker>
        <p className="mt-3 max-w-[52ch] font-serif text-[16px] leading-[1.75] text-ink/85">
          Your library is kept only in this browser. Download a backup now and then, and use it to
          bring everything back here or on another device.
        </p>
        <p className="mt-3 font-sans text-[12px] text-muted">
          {books.length} {books.length === 1 ? "book" : "books"} · {quotes.length}{" "}
          {quotes.length === 1 ? "sentence" : "sentences"} · {learnings.length}{" "}
          {learnings.length === 1 ? "learning" : "learnings"}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={download} disabled={!isLoaded}>
            <Download size={14} strokeWidth={1.5} aria-hidden="true" />
            Download a backup
          </Button>
          <Button onClick={() => fileInput.current?.click()}>
            <Upload size={14} strokeWidth={1.5} aria-hidden="true" />
            Restore from a backup
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => chooseFile(e.target.files?.[0])}
          />
        </div>

        {pending && (
          <div role="alertdialog" aria-label="Confirm restore" className="mt-6 rounded-btn border border-line bg-paper-deep/50 p-4">
            <p className="font-sans text-[13px] text-ink">
              {pending.fileName} holds {pending.state.books.length} books, {pending.state.quotes.length} sentences
              and {pending.state.learnings.length} learnings. Restoring replaces everything here now.
            </p>
            <div className="mt-3 flex gap-2">
              <Button
                tone="solid"
                size="sm"
                onClick={() => {
                  replaceLibrary(pending.state);
                  setPending(undefined);
                  setMessage({ tone: "ok", text: "Your library has been restored." });
                }}
              >
                Replace and restore
              </Button>
              <Button tone="quiet" size="sm" onClick={() => setPending(undefined)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {message && (
          <p role="status" className={`mt-4 font-sans text-[13px] ${message.tone === "error" ? "text-burgundy" : "text-forest"}`}>
            {message.text}
          </p>
        )}
      </section>

      <div className="rule mt-12" aria-hidden="true" />

      <section className="mt-12">
        <Kicker>Start fresh</Kicker>
        <p className="mt-3 max-w-[52ch] font-sans text-[13px] leading-relaxed text-muted">
          Clears every book, sentence and learning from this browser. Download a backup first if you
          might want them back.
        </p>
        <ConfirmButton
          className="-ml-2.5 mt-3"
          size="md"
          label="Clear the library"
          confirmLabel="Clear everything for good?"
          onConfirm={() => {
            replaceLibrary({ ...EMPTY_LIBRARY, profile });
            setMessage({ tone: "ok", text: "The library is empty again." });
          }}
        />
      </section>
    </div>
  );
}

function NameForm({ initial, onSave }: { initial: string; onSave: (name: string) => void }) {
  const [name, setName] = useState(initial);
  const [saved, setSaved] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave(name);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <form onSubmit={submit} className="max-w-sm">
      <Field label="Your name" hint="Used in the greeting on the Reading Room." htmlFor="name">
        <div className="flex gap-2">
          <input
            id="name"
            className={inputClass}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSaved(false);
            }}
            placeholder="Your first name"
            autoComplete="given-name"
          />
          <Button type="submit" tone="solid">
            {saved ? "Saved" : "Save"}
          </Button>
        </div>
      </Field>
    </form>
  );
}
