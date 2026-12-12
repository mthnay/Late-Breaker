"use client";

import { useActionState } from "react";
import { saveSettingsAction, type SettingsFormState } from "@/app/admin/settings-actions";
import { SETTING_GROUPS, type Settings } from "@/lib/settings-schema";

export default function SettingsForm({ initial }: { initial: Settings }) {
  const [state, action, pending] = useActionState<SettingsFormState, FormData>(saveSettingsAction, {});
  const values = state.values ?? initial;
  const errors = state.errors ?? {};

  return (
    <form action={action} className="space-y-6">
      {SETTING_GROUPS.map((group) => (
        <section key={group.title} className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <h2 className="font-semibold">{group.title}</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {group.fields.map((f) => {
              const err = errors[f.key];
              const props = {
                name: f.key,
                defaultValue: values[f.key],
                placeholder: "placeholder" in f ? f.placeholder : undefined,
                className: "field",
                "aria-invalid": err ? true : undefined,
              };
              return (
                <label key={f.key} className={`text-sm font-medium ${f.type === "textarea" ? "sm:col-span-2" : ""}`}>
                  {f.label}
                  {f.type === "textarea" ? <textarea rows={3} {...props} /> : <input type={f.type} {...props} />}
                  {"help" in f && <span className="mt-1 block font-normal text-slate-500">{f.help}</span>}
                  {err && <span className="mt-1 block text-red-600">{err}</span>}
                </label>
              );
            })}
          </div>
        </section>
      ))}

      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="btn-primary px-6 py-3">
          {pending ? "Kaydediliyor…" : "Kaydet"}
        </button>
        {state.saved && !pending && (
          <p role="status" className="text-sm text-emerald-700">
            ✓ Kaydedildi, sitede güncellendi.
          </p>
        )}
        {errors.form && (
          <p role="alert" className="text-sm text-red-600">
            {errors.form}
          </p>
        )}
      </div>
    </form>
  );
}
