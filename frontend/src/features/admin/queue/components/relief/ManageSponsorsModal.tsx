import { useEffect, useMemo, useRef, useState } from 'react';
import checkIcon from '../../../../../assets/admin/queue/relief/check.svg';
import plusCircleIcon from '../../../../../assets/admin/queue/relief/plus-circle.svg';
import plusIcon from '../../../../../assets/admin/queue/relief/plus.svg';
import trashInkIcon from '../../../../../assets/admin/queue/relief/trash-ink.svg';
import trashIcon from '../../../../../assets/admin/queue/relief/trash.svg';
import uploadIcon from '../../../../../assets/admin/queue/relief/upload.svg';
import { Modal } from '../../../../../components/Modal';
import { DONATION_CATEGORY_LABELS, toDonationCategory, type DonationCategory } from '../../../../../data/queue';
import {
  createSponsor,
  deleteSponsor,
  fetchSponsorInventoryItems,
  fetchSponsorList,
  inventoryKey,
  removeSponsorLogo,
  replaceSponsorItems,
  updateSponsor,
  uploadSponsorLogo,
  type SponsorInventoryOption,
} from '../../../../../services/adminSponsors';
import { ApiError, apiUrl } from '../../../../../services/api';
import type { SponsorDto } from '../../../../../services/sponsors';
import closeIcon from '../../../../../assets/admin/queue/relief/close.svg';
import { freeText, thingName } from '../../../../../lib/fieldRules';

const TITLE_ID = 'rq-sponsors-title';
const INVENTORY_LIST_ID = 'rq-sponsors-inventory';
/** Draft id of a sponsor that isn't saved yet. */
const NEW_ID = -1;
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

interface DraftItem {
  key: number;
  name: string;
  category: DonationCategory;
  quantity: string;
  unit: string;
  /** Saved before the Inventory link existed: saving adds its whole quantity to Inventory. */
  unlinked: boolean;
}

interface Draft {
  id: number;
  name: string;
  description: string;
  items: DraftItem[];
}

let nextKey = 1;
const toDraft = (s: SponsorDto): Draft => ({
  id: s.id as number,
  name: s.name,
  description: s.description ?? '',
  items: (s.items ?? []).map((i) => {
    return {
      key: nextKey++,
      name: i.name,
      category: toDonationCategory(i.category),
      quantity: String(i.quantity ?? 0),
      unit: i.unit ?? '',
      unlinked: i.inventoryItemId == null,
    };
  }),
});
const emptyDraft = (): Draft => ({ id: NEW_ID, name: '', description: '', items: [] });

/** "Philippine Red Cross" -> "PRC", "SM Foundation" -> "SMF", "DSWD" -> "DSWD". */
function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '+';
  if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
  return words
    .map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w[0].toUpperCase()))
    .join('')
    .slice(0, 4);
}

const itemCount = (n: number) => `${n} donated item${n === 1 ? '' : 's'}`;

/**
 * Manage Relief Sponsors & Donations (Figma 2362:24422): active partners on the left, the selected
 * partner's name, tagline, logo and donated items on the right. Saves through /api/admin/sponsors, which
 * feeds the public Sponsors card and View All Goods and keeps Inventory > Items in step:
 * every item must already be in Inventory, and raising or lowering a quantity adds or takes the difference.
 */
export function ManageSponsorsModal({ onClose }: { onClose: () => void }) {
  const [sponsors, setSponsors] = useState<SponsorDto[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  /** Logo picked but not uploaded yet (uploaded on Save, so a new sponsor gets it too). */
  const [logo, setLogo] = useState<{ id: number; url: string; file: File } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  /** Inventory > Items, for suggestions, units and the "add it to Inventory first" warning. */
  const [inventory, setInventory] = useState<SponsorInventoryOption[] | null>(null);
  const [inventoryFailed, setInventoryFailed] = useState(false);
  const inventoryByName = useMemo(
    () => (inventory ? new Map(inventory.map((item) => [inventoryKey(item.name), item])) : null),
    [inventory],
  );

  const load = (selectId?: number) => {
    fetchSponsorList()
      .then((list) => {
        setSponsors(list);
        setLoadError(false);
        const pick = list.find((s) => s.id === selectId) ?? list[0];
        setDraft(pick ? toDraft(pick) : emptyDraft());
      })
      .catch(() => setLoadError(true));
  };
  const loadInventory = () => {
    fetchSponsorInventoryItems()
      .then((list) => {
        setInventory(list);
        setInventoryFailed(false);
      })
      .catch(() => setInventoryFailed(true));
  };
  useEffect(() => {
    load();
    loadInventory();
  }, []);
  useEffect(() => () => (logo ? URL.revokeObjectURL(logo.url) : undefined), [logo]);

  const select = (draftToShow: Draft) => {
    setDraft(draftToShow);
    setLogo(null);
    setErrors({});
    setMessage(null);
    setConfirmRemove(false);
  };
  const patch = (change: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...change } : d));
  const patchItem = (key: number, change: Partial<DraftItem>) =>
    setDraft((d) => (d ? { ...d, items: d.items.map((i) => (i.key === key ? { ...i, ...change } : i)) } : d));

  const total = draft?.items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0) ?? 0;

  const validate = (d: Draft) => {
    const found: Record<string, string> = {};
    const nameProblem = thingName('Sponsor / agency name').error(d.name, { required: true, max: 80 });
    if (nameProblem) found.name = nameProblem;
    const descriptionProblem = freeText('Tagline').error(d.description, { max: 120 });
    if (descriptionProblem) found.description = descriptionProblem;
    d.items.forEach((item, index) => {
      if (!item.name.trim()) found[`items.${index}.name`] = 'Item name is required.';
      else if (inventoryByName) {
        const match = inventoryByName.get(inventoryKey(item.name));
        if (!match) found[`items.${index}.name`] = `Not in Inventory. Add "${item.name.trim()}" in Inventory > Items first.`;
        else if (d.items.slice(0, index).some((other) => inventoryKey(other.name) === inventoryKey(item.name)))
          found[`items.${index}.name`] = `${match.name} is already listed above.`;
      }
      if (!/^\d+$/.test(item.quantity.trim())) found[`items.${index}.quantity`] = 'Whole number.';
    });
    return found;
  };

  const save = async () => {
    if (!draft || saving) return;
    const found = validate(draft);
    setErrors(found);
    setMessage(null);
    if (Object.keys(found).length > 0) {
      setMessage({ tone: 'error', text: 'Please check the highlighted fields.' });
      return;
    }
    const name = draft.name.trim();
    const description = draft.description.trim();
    const items = draft.items.map((i) => ({ name: i.name.trim(), category: i.category, quantity: Number(i.quantity), unit: i.unit.trim() }));
    setSaving(true);
    let id = draft.id;
    try {
      // 1) name and tagline; a new sponsor gets its id here
      if (id === NEW_ID) {
        id = (await createSponsor(name, description)).id as number;
        // Remember it, so a retry (e.g. after adding a missing item in Inventory) doesn't add the sponsor twice.
        setDraft((d) => (d ? { ...d, id } : d));
      } else {
        await updateSponsor(id, name, description);
      }
      // 2) items: the server checks each one against Inventory and moves stock by the difference
      await replaceSponsorItems(id, items);
      // 3) logo picked in this session
      if (logo && logo.id === draft.id) await uploadSponsorLogo(id, logo.file);
      setLogo(null);
      setMessage({ tone: 'ok', text: 'Saved. Inventory and the public Sponsors card were updated.' });
      load(id);
      loadInventory();
    } catch (error) {
      const body = (error instanceof ApiError ? error.body : null) as { message?: string; errors?: Record<string, string> } | null;
      setErrors(body?.errors ?? {});
      setMessage({ tone: 'error', text: body?.message ?? "Couldn't save the sponsor. Please try again." });
      if (id !== NEW_ID) load(id);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!draft || saving) return;
    if (draft.id === NEW_ID) {
      select(sponsors?.[0] ? toDraft(sponsors[0]) : emptyDraft());
      return;
    }
    setSaving(true);
    try {
      await deleteSponsor(draft.id);
      setMessage(null);
      setConfirmRemove(false);
      load();
      loadInventory();
    } catch (error) {
      // 409 explains why, e.g. Inventory no longer has enough of an item to take it back.
      const body = (error instanceof ApiError ? error.body : null) as { message?: string } | null;
      setConfirmRemove(false);
      setMessage({ tone: 'error', text: body?.message ?? "Couldn't remove the sponsor. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const pickLogo = (file: File | undefined) => {
    if (!file || !draft) return;
    if (!LOGO_TYPES.includes(file.type)) setMessage({ tone: 'error', text: 'Logo must be a PNG, JPG or WEBP image.' });
    else if (file.size > 1024 * 1024) setMessage({ tone: 'error', text: 'Logo must be 1 MB or smaller.' });
    else {
      setLogo({ id: draft.id, url: URL.createObjectURL(file), file });
      setMessage({ tone: 'ok', text: 'New logo ready. Click Save Changes to upload it.' });
    }
  };

  const dropLogo = async () => {
    if (!draft || saving) return;
    if (logo && logo.id === draft.id) {
      setLogo(null);
      setMessage(null);
      return;
    }
    setSaving(true);
    try {
      await removeSponsorLogo(draft.id);
      setMessage({ tone: 'ok', text: 'Logo removed.' });
      load(draft.id);
    } catch {
      setMessage({ tone: 'error', text: "Couldn't remove the logo. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const input = (key?: string) =>
    `h-7.5 w-full rounded-lg border bg-white px-3 font-heading text-caption text-ink outline-none focus:border-primary ${
      key && errors[key] ? 'border-rq-danger' : 'border-rq-sponsor-border'
    }`;
  const smallButton =
    'flex h-8 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 font-heading text-caption font-semibold transition-colors disabled:cursor-wait disabled:opacity-60';

  const selectedSaved = sponsors?.find((s) => s.id === draft?.id);
  const savedLogo = selectedSaved?.logoUrl ? apiUrl(selectedSaved.logoUrl) : null;
  const tileLogo = logo && logo.id === draft?.id ? logo.url : savedLogo;

  return (
    <Modal onClose={onClose} labelledBy={TITLE_ID} contained closeOnBackdrop tinted>
      {(close) => (
        <section className="flex w-194.5 flex-col overflow-hidden rounded-[15px] border border-rq-sponsor-frame bg-white shadow-raised">
          <header className="flex h-16 items-center justify-between bg-rq-sponsor-navy pr-6.5 pl-5.25">
            <div>
              <h2 id={TITLE_ID} className="font-body text-button font-semibold text-white">
                Manage Relief Sponsors &amp; Donations
              </h2>
              <p className="font-heading text-caption font-medium text-rq-sponsor-sub">
                Changes update the Public Sponsors card, View All Goods and Inventory &gt; Items
              </p>
            </div>
            <button type="button" onClick={close} aria-label="Close" className="flex size-7 cursor-pointer items-center justify-center rounded-md hover:bg-white/15">
              <img src={closeIcon} alt="" width={17} height={17} />
            </button>
          </header>

          <div className="flex h-142">
            <aside className="flex w-65 shrink-0 flex-col justify-between border-r border-rq-panel bg-rq-panel p-3.5 pr-4">
              <div className="flex min-h-0 flex-col gap-2">
                <div className="flex items-center justify-between pl-1">
                  <p className="font-heading text-caption font-bold tracking-wide text-rq-sponsor-ink uppercase">Active Partners</p>
                  <span className="font-heading text-caption font-bold text-rq-sponsor-ink">{sponsors?.length ?? '–'}</span>
                </div>
                <ul className="flex min-h-0 flex-col gap-1.25 overflow-y-auto">
                  {loadError && <li className="px-1 text-caption text-rq-danger">Couldn't load sponsors.</li>}
                  {sponsors?.map((s) => {
                    const active = draft?.id === s.id;
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          onClick={() => select(toDraft(s))}
                          aria-current={active}
                          className={`flex h-11.75 w-full cursor-pointer items-center gap-2 rounded-[11px] border pr-2 pl-2.25 text-left transition-colors ${
                            active ? 'border-rq-sponsor-navy bg-rq-sponsor-navy' : 'border-rq-sponsor-border bg-white hover:border-rq-sponsor-ink'
                          }`}
                        >
                          <span
                            className={`flex size-7 shrink-0 items-center justify-center rounded-lg font-heading text-[8px] leading-none font-bold ${
                              active ? 'bg-rq-sponsor-badge text-white' : 'bg-rq-sponsor-chip text-rq-sponsor-navy'
                            }`}
                          >
                            {s.logoUrl ? <img src={apiUrl(s.logoUrl)} alt="" className="size-full rounded-lg bg-white object-contain p-0.5" /> : initials(s.name)}
                          </span>
                          <span className="min-w-0">
                            <span className={`block truncate font-heading text-caption font-bold ${active ? 'text-white' : 'text-rq-sponsor-ink'}`}>{s.name}</span>
                            <span className="block font-heading text-[10px] leading-3 text-rq-sponsor-muted">{itemCount(s.items?.length ?? 0)}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                  {draft?.id === NEW_ID && sponsors && sponsors.length > 0 && (
                    <li className="flex h-11.75 items-center gap-2 rounded-[11px] border border-rq-sponsor-navy bg-rq-sponsor-navy pl-2.25">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-rq-sponsor-badge font-heading text-[8px] font-bold text-white">
                        {initials(draft.name)}
                      </span>
                      <span className="truncate font-heading text-caption font-bold text-white">{draft.name.trim() || 'New sponsor'}</span>
                    </li>
                  )}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => select(emptyDraft())}
                className={`${smallButton} h-8.25 w-full border border-rq-sponsor-ink bg-white text-rq-sponsor-navy hover:bg-rq-sponsor-chip`}
              >
                <img src={plusCircleIcon} alt="" width={16} height={16} />
                Add New Sponsor
              </button>
            </aside>

            {draft ? (
              <div className="flex min-w-0 grow flex-col gap-4.5 px-5 pt-5.25 pb-4">
                <div className="flex flex-col gap-3 rounded-xl border border-surface bg-rq-panel px-3.5 py-3.25">
                  <div className="flex items-center justify-between">
                    <p className="font-heading text-caption font-bold tracking-wide text-rq-label uppercase">Partner Profile &amp; Branding</p>
                    <p className="font-heading text-caption font-medium text-rq-label">PNG, JPG, WEBP • Max 1 MB</p>
                  </div>
                  <div className="flex gap-3.5">
                    <div className="flex w-24.25 shrink-0 flex-col items-center gap-2 pt-1.75">
                      <div className="flex h-14 w-21 flex-col items-center justify-center overflow-hidden rounded-xl border border-rq-sponsor-border bg-white">
                        {tileLogo ? (
                          <img src={tileLogo} alt="Logo preview" className="size-full object-contain" />
                        ) : (
                          <>
                            <span className="font-heading text-button font-bold text-rq-sponsor-navy">{initials(draft.name)}</span>
                            <span className="max-w-19 truncate font-heading text-[8px] leading-2.5 font-medium text-rq-sponsor-logo-ink">
                              {draft.name.trim() || 'New sponsor'}
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className={`${smallButton} h-6.5 w-24 gap-1 border border-rq-sponsor-border bg-white px-1 whitespace-nowrap text-rq-sponsor-navy hover:bg-rq-sponsor-chip`}
                      >
                        <img src={uploadIcon} alt="" width={14} height={14} />
                        Upload Logo
                      </button>
                      {tileLogo && (
                        <button
                          type="button"
                          onClick={() => void dropLogo()}
                          disabled={saving}
                          className="cursor-pointer font-heading text-[10px] font-semibold text-rq-danger hover:underline disabled:cursor-wait"
                        >
                          Remove logo
                        </button>
                      )}
                      <input
                        ref={fileRef}
                        type="file"
                        accept={LOGO_TYPES.join(',')}
                        className="hidden"
                        onChange={(e) => {
                          pickLogo(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </div>
                    <div className="flex min-w-0 grow flex-col gap-2.25">
                      <label className="flex flex-col gap-0.75 font-heading text-caption font-semibold text-rq-sponsor-field">
                        Sponsor / Agency Name
                        <input value={draft.name} maxLength={80} onChange={(e) => patch({ name: thingName().format(e.target.value) })} className={input('name')} />
                      </label>
                      <label className="flex flex-col gap-0.75 font-heading text-caption font-semibold text-rq-sponsor-field">
                        Tagline / Contribution Summary
                        <input value={draft.description} maxLength={120} onChange={(e) => patch({ description: freeText().format(e.target.value) })} className={input('description')} />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex min-h-0 grow flex-col gap-1.75">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-heading text-caption font-bold tracking-wide text-rq-sponsor-ink uppercase">Donated Relief Items</p>
                      <p className="font-heading text-[10px] leading-3 text-ink-soft">
                        From Inventory &gt; Items · quantity changes update stock
                      </p>
                      {inventoryFailed && (
                        <p role="alert" className="font-heading text-[10px] leading-3 text-rq-danger">
                          Couldn&apos;t load Inventory items.{' '}
                          <button type="button" onClick={loadInventory} className="cursor-pointer font-bold underline">
                            Try again
                          </button>
                        </p>
                      )}
                      <datalist id={INVENTORY_LIST_ID}>
                        {inventory?.map((option) => (
                          <option key={option.id} value={option.name} />
                        ))}
                      </datalist>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full border border-rq-claimed-border bg-rq-claimed px-2.5 py-0.5 whitespace-nowrap font-heading text-caption font-bold text-rq-claimed-ink tabular-nums">
                        {total.toLocaleString()} total units
                      </span>
                      <button
                        type="button"
                        onClick={() => patch({ items: [...draft.items, { key: nextKey++, name: '', category: 'FOOD', quantity: '', unit: '', unlinked: false }] })}
                        className={`${smallButton} h-6.25 border border-rq-sponsor-border bg-rq-sponsor-chip whitespace-nowrap text-rq-sponsor-navy hover:border-rq-sponsor-ink`}
                      >
                        <img src={plusIcon} alt="" width={16} height={16} />
                        Add Item
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-[9.125rem_6.75rem_4.3rem_4.4rem_1fr] gap-1.75 pl-2.75 font-heading text-[10px] leading-3 font-bold tracking-wide text-rq-label uppercase">
                    <span>Item Name</span>
                    <span>Category</span>
                    <span>Quantity</span>
                    <span>Unit</span>
                  </div>
                  <ul className="flex min-h-0 flex-col gap-1.75 overflow-y-auto">
                    {draft.items.length === 0 && <li className="py-3 text-center text-caption text-rq-sponsor-muted">No items yet. Use Add Item.</li>}
                    {draft.items.map((item, index) => {
                      const match = item.name.trim() ? inventoryByName?.get(inventoryKey(item.name)) : undefined;
                      const nameError = errors[`items.${index}.name`];
                      const quantityError = errors[`items.${index}.quantity`];
                      let note: { tone: 'error' | 'warn' | 'info'; text: string } | null = null;
                      if (nameError) note = { tone: 'error', text: nameError };
                      else if (quantityError && quantityError.length > 14) note = { tone: 'error', text: quantityError };
                      else if (item.name.trim() && inventoryByName && !match)
                        note = { tone: 'error', text: `Not in Inventory. Add "${item.name.trim()}" in Inventory > Items first.` };
                      else if (match && item.unlinked)
                        note = {
                          tone: 'warn',
                          text: `Not counted in Inventory yet. Save to add ${Number(item.quantity || 0).toLocaleString()} ${match.unit} (Inventory now: ${match.quantity.toLocaleString()}).`,
                        };
                      else if (match) note = { tone: 'info', text: `In Inventory: ${match.quantity.toLocaleString()} ${match.unit}` };
                      return (
                        <li key={item.key} className="flex shrink-0 flex-col gap-0.5 rounded-[11px] border border-rq-sponsor-row bg-rq-panel pt-2 pr-2.5 pb-1.5 pl-2.75">
                          <div className="grid grid-cols-[9.125rem_6.75rem_4.3rem_4.4rem_1fr] items-center gap-1.75">
                            <input
                              aria-label="Item name"
                              value={item.name}
                              list={INVENTORY_LIST_ID}
                              placeholder="Pick from Inventory"
                              onChange={(e) => {
                                const found = inventoryByName?.get(inventoryKey(e.target.value));
                                patchItem(
                                  item.key,
                                  found ? { name: e.target.value, unit: found.unit, category: toDonationCategory(found.category) } : { name: e.target.value },
                                );
                              }}
                              className={`${input(`items.${index}.name`)} h-6.5`}
                            />
                            <input
                              aria-label="Category"
                              readOnly
                              title="The category comes from Inventory > Items"
                              placeholder="—"
                              value={DONATION_CATEGORY_LABELS[match ? toDonationCategory(match.category) : item.category]}
                              className={`${input()} h-6.5 cursor-default bg-rq-panel text-rq-sponsor-muted`}
                            />
                            <input
                              aria-label="Quantity"
                              inputMode="numeric"
                              value={item.quantity}
                              onChange={(e) => patchItem(item.key, { quantity: e.target.value.replace(/\D/g, '') })}
                              className={`${input(`items.${index}.quantity`)} h-6.5 tabular-nums`}
                            />
                            <input
                              aria-label="Unit"
                              readOnly
                              title="The unit comes from Inventory > Items"
                              placeholder="—"
                              value={match?.unit ?? item.unit}
                              className={`${input()} h-6.5 cursor-default bg-rq-panel text-rq-sponsor-muted`}
                            />
                            <button
                              type="button"
                              onClick={() => patch({ items: draft.items.filter((i) => i.key !== item.key) })}
                              aria-label={`Remove ${item.name || 'item'}`}
                              className="flex size-6.5 cursor-pointer items-center justify-center justify-self-center rounded-md hover:bg-rq-danger-soft"
                            >
                              <img src={trashInkIcon} alt="" width={14} height={14} />
                            </button>
                          </div>
                          {note && (
                            <p
                              role={note.tone === 'error' ? 'alert' : undefined}
                              className={`font-heading text-[10px] leading-3 ${
                                note.tone === 'error' ? 'font-semibold text-rq-danger' : note.tone === 'warn' ? 'font-semibold text-aq-mid-ink' : 'text-rq-sponsor-muted'
                              }`}
                            >
                              {note.text}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {message && (
                  <p role={message.tone === 'error' ? 'alert' : 'status'} className={`text-caption ${message.tone === 'error' ? 'text-rq-danger' : 'text-rq-claimed-ink'}`}>
                    {message.text}
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-rq-panel pt-3.25">
                  {confirmRemove ? (
                    <span className="flex items-center gap-2 font-heading text-caption text-rq-danger">
                      Remove {selectedSaved?.name ?? 'this sponsor'}? Its quantities leave Inventory.
                      <button type="button" onClick={() => void remove()} className={`${smallButton} h-7 bg-rq-danger text-white hover:brightness-110`}>
                        Remove
                      </button>
                      <button type="button" onClick={() => setConfirmRemove(false)} className={`${smallButton} h-7 border border-rq-sponsor-border bg-white text-ink`}>
                        Keep
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => (draft.id === NEW_ID ? void remove() : setConfirmRemove(true))}
                      disabled={saving}
                      className={`${smallButton} h-7.25 border border-rq-danger-border bg-rq-danger-soft text-rq-danger hover:border-rq-danger`}
                    >
                      <img src={trashIcon} alt="" width={16} height={16} />
                      {draft.id === NEW_ID ? 'Discard' : 'Remove Sponsor'}
                    </button>
                  )}
                  <div className="flex items-center gap-1.75">
                    <button
                      type="button"
                      onClick={close}
                      className={`${smallButton} h-7.25 border border-rq-sponsor-border bg-white px-4 text-ink hover:bg-rq-panel`}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void save()}
                      disabled={saving}
                      className={`${smallButton} h-7 bg-rq-sponsor-navy px-4 text-white hover:bg-rq-hover`}
                    >
                      <img src={checkIcon} alt="" width={16} height={16} />
                      {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="m-auto text-body text-rq-label">{loadError ? "Couldn't reach the server." : 'Loading sponsors…'}</p>
            )}
          </div>
        </section>
      )}
    </Modal>
  );
}
