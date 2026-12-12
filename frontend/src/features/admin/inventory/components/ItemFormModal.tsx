import { useEffect, useMemo, useRef, useState } from 'react';
import { freeText, numberError, thingName, todayIso } from '../../../../lib/fieldRules';
import calendarIcon from '../../../../assets/admin/inventory/calendar.svg';
import { Button } from '../../../../components/Button';
import { ExitTab } from '../../../../components/ExitTab';
import { Modal } from '../../../../components/Modal';
import { ITEM_GROUPS, SUPPLIER_SUGGESTIONS, itemGroupOf } from '../../../../data/admin/inventory';
import {
  LEVEL_KEY,
  adjustInventoryStock,
  createInventoryItem,
  fetchCategoryOptions,
  restoreInventoryItem,
  updateInventoryItem,
  type BackendItemCategory,
  type CategoryOptions,
  type ItemSpecPayload,
  type LevelField,
  type PackagingField,
  type toUiInventoryItem,
} from '../../../../services/inventoryApi';
import { describeApiError } from '../../../../services/api';
import { archiveItem } from '../../../../services/inventoryArchive';
import { useToast } from '../toast/toastContext';
import { formatUniformName } from '../../../../utils/formatName';
import { FormField } from './FormField';
import { ComboPicker, SelectPicker } from './PickerField';

export type EditableItem = ReturnType<typeof toUiInventoryItem>;

interface ItemFormModalProps {
  /** The row being edited (Figma 2370:6011 Edit Item); omit for Add new item (Figma 2370:5952). */
  item?: EditableItem;
  onClose: () => void;
  onSaved: () => void;
}

/** Container value for a supply given per piece (no box or case); the backend clears the container. */
const PER_PIECE = 'none';
const TITLE_ID = 'item-form-title';
const INPUT_BOX =
  'h-control w-full rounded-field border-[0.5px] border-black/17 bg-field-fill px-control-x py-control-y type-input font-bold text-legend-ink/80 shadow-raised outline-none placeholder:text-legend-ink/36 focus:border-navy disabled:opacity-60';

type Levels = Record<LevelField, string>;
const EMPTY_LEVELS: Levels = { SUBCATEGORY: '', PRODUCT_TYPE: '', VARIANT: '', BRAND: '' };

const text = (value: string | null | undefined) => value ?? '';
const numberText = (value: number | null | undefined) => (value == null ? '' : String(value));
const parseNumber = (value: string) => (value.trim() === '' ? null : Number(value));

/** The most one item row may hold, and what the name and supplier boxes accept (same rules as the server). */
const MAX_STOCK = 9_999_999;
const ITEM_NAME_RULE = thingName('Item name');
const SUPPLIER_RULE = thingName('Supplier');

/** Reasons offered when stock is changed in Edit Item; any other reason can be typed. */
const ADD_REASONS = ['Supply received', 'Returned to stock', 'Count correction'];
const REMOVE_REASONS = ['Given out', 'Damaged', 'Expired', 'Lost', 'Count correction'];

/**
 * Add new item / Edit Item popup over the Items tab.
 * The fields follow the backend's category schema (GET /category-options): each category has its own
 * classification levels (e.g. Food: Type, Product, Variant, Brand), base units, and the packaging each
 * unit needs (container and units per container, content per unit, pieces, dimensions or size).
 * Every supply is its own row; adding the exact same supply again (same product, supplier and expiry)
 * adds to its existing row.
 */
export function ItemFormModal({ item, onClose, onSaved }: ItemFormModalProps) {
  const raw = item?.raw;
  const [schema, setSchema] = useState<CategoryOptions | null>(null);
  const [category, setCategory] = useState<BackendItemCategory>(
    item ? itemGroupOf(item.backendCategory).backend : ITEM_GROUPS[0].backend,
  );
  const [levels, setLevels] = useState<Levels>({
    SUBCATEGORY: text(raw?.subcategory),
    PRODUCT_TYPE: text(raw?.productType),
    VARIANT: text(raw?.productVariant),
    BRAND: text(raw?.brand),
  });
  const [name, setName] = useState(item?.baseName ?? '');
  const [expirationDate, setExpirationDate] = useState(item?.rawExpiration ?? '');
  const dateRef = useRef<HTMLInputElement>(null);
  const [unitChoice, setUnit] = useState(raw?.unit ?? '');
  // A saved supply without a container was given per piece.
  const [containerType, setContainerType] = useState(raw ? text(raw.containerType) || PER_PIECE : '');
  const [unitsPerContainer, setUnitsPerContainer] = useState(numberText(raw?.unitsPerContainer));
  const [packageSize, setPackageSize] = useState(numberText(raw?.packageSize));
  const [packageSizeUnit, setPackageSizeUnit] = useState(text(raw?.packageSizeUnit));
  const [piecesPerUnit, setPiecesPerUnit] = useState(numberText(raw?.piecesPerUnit));
  const [size, setSize] = useState(text(raw?.itemSize));
  const [widthMeters, setWidthMeters] = useState(numberText(raw?.widthMeters));
  const [lengthMeters, setLengthMeters] = useState(numberText(raw?.lengthMeters));
  // A new item starts empty (placeholder 0) so nothing has to be deleted before typing.
  const [quantity, setQuantity] = useState(item ? String(item.quantity) : '');
  const [looseUnits, setLooseUnits] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState(String(item?.lowStockThreshold ?? 10));
  const [supplier, setSupplier] = useState(item?.supplier ?? '');
  // Edit Item changes stock by adding or removing an amount, with a reason for the Stock Log.
  const [stockAction, setStockAction] = useState<'add' | 'remove'>('add');
  const [stockAmount, setStockAmount] = useState('');
  const [stockReason, setStockReason] = useState('');
  const [today] = useState(() => todayIso());
  const [saving, setSaving] = useState<'save' | 'archive' | null>(null);
  const toast = useToast();

  // Closing with unsaved changes asks first (Escape, Exit and Cancel).
  const snapshot = JSON.stringify([
    category, levels, name, expirationDate, unitChoice, containerType, unitsPerContainer, packageSize,
    packageSizeUnit, piecesPerUnit, size, widthMeters, lengthMeters, quantity, looseUnits, lowStockThreshold,
    supplier, stockAmount, stockReason,
  ]);
  const initialSnapshot = useRef(snapshot);
  const confirmDiscard = () =>
    snapshot === initialSnapshot.current || window.confirm('Discard your changes to this item?');
  const requestClose = () => {
    if (confirmDiscard()) onClose();
  };
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    // Loaded fresh each time the form opens, so values just saved (typed in as a new option) are offered.
    fetchCategoryOptions()
      .then((loaded) => {
        if (active) setSchema(loaded);
      })
      .catch((err) => {
        if (active) setError(describeApiError(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const categorySchema = schema?.categories.find((c) => c.value === category);
  const categoryLevels = useMemo(() => categorySchema?.levels ?? [], [categorySchema]);
  const baseUnits = categorySchema?.baseUnits ?? [];
  const isRice = category === 'FOOD' && levels.SUBCATEGORY.trim().toLowerCase() === 'rice';
  // Rice is always counted per sack (rows of loose kg, left from sacks opened for bundles, keep kg).
  const riceBySack = isRice && raw?.unit !== 'kg';
  // Sack as a unit is for rice only; other food packed in sacks picks sack as its container.
  const unitChoices = baseUnits.map((r) => r.baseUnit).filter((u) => !(category === 'FOOD' && u === 'sack' && !isRice));
  // A new item uses the category's first unit until one is picked.
  const unit = riceBySack
    ? 'sack'
    : (!item && categorySchema && !baseUnits.some((r) => r.baseUnit === unitChoice)) || (category === 'FOOD' && !isRice && unitChoice === 'sack')
      ? (unitChoices[0] ?? '')
      : unitChoice;
  const rule = baseUnits.find((r) => r.baseUnit === unit);
  const needs = (field: PackagingField) => Boolean(rule?.requires.includes(field));
  // Boxes or cases were picked; Per piece (or nothing yet chosen) counts single units.
  const inContainers = needs('CONTAINER') && containerType !== '' && containerType !== PER_PIECE;
  const needsExpiration = categorySchema?.requiresExpiration ?? false;
  if (unit && !unitChoices.includes(unit)) unitChoices.unshift(unit);

  /** Options for a level: saved values of this category at this depth, narrowed by the parent level's value. */
  const optionsFor = (depth: number, parentDepth: number): string[] => {
    if (!schema) return [];
    const parentField = categoryLevels.find((level) => level.depth === parentDepth)?.field;
    const parentValue = parentField ? levels[parentField].trim().toLowerCase() : '';
    return schema.options
      .filter((o) => o.category === category && o.depth === depth)
      .filter((o) => parentDepth === 0 || !parentValue || o.parentValue.toLowerCase() === parentValue)
      .map((o) => o.value)
      .filter((value, index, all) => all.indexOf(value) === index);
  };

  /** Setting a level clears the levels that depend on it. */
  const changeLevel = (field: LevelField, value: string) => {
    const depth = categoryLevels.find((level) => level.field === field)?.depth ?? 0;
    setLevels((prev) => {
      const next = { ...prev, [field]: value };
      const cleared = new Set([depth]);
      for (const level of categoryLevels) {
        if (cleared.has(level.parentDepth)) {
          next[level.field] = '';
          cleared.add(level.depth);
        }
      }
      return next;
    });
  };

  const changeCategory = (next: BackendItemCategory) => {
    setCategory(next);
    setLevels(EMPTY_LEVELS);
    setUnit(schema?.categories.find((c) => c.value === next)?.baseUnits[0]?.baseUnit ?? '');
    setContainerType('');
    setUnitsPerContainer('');
    setLooseUnits('');
    setPackageSize('');
    setPackageSizeUnit('');
    setPiecesPerUnit('');
    setSize('');
    setWidthMeters('');
    setLengthMeters('');
  };

  const handleSubmit = async () => {
    const trimmedName = formatUniformName(name);
    const trimmedSupplier = supplier.trim();
    // Container stock is sent as its total in single units (full containers × units each + loose units).
    const parsedQty = countByContainer ? totalUnits : Number.parseInt(quantity || '0', 10);
    const parsedThreshold = Number.parseInt(lowStockThreshold, 10);

    const nameProblem = ITEM_NAME_RULE.error(trimmedName, { required: true });
    if (nameProblem) return setError(nameProblem);
    setName(trimmedName);
    if (countByContainer && fullContainers > 0 && perContainer <= 0) {
      return setError(`Enter how many ${unitLabel} are in one ${containerName}.`);
    }
    if (!item && (Number.isNaN(parsedQty) || parsedQty <= 0)) {
      return setError('Enter the stock being added; it must be more than 0.');
    }
    // Edit Item: the amount added or removed, signed for the Stock Log.
    const changeAmount = Number.parseInt(stockAmount || '0', 10);
    if (item) {
      if (Number.isNaN(changeAmount) || changeAmount < 0) return setError('The stock amount must be 0 or more.');
      if (stockAction === 'remove' && changeAmount > item.quantity) {
        return setError(`Only ${item.quantity} ${unitLabel} are in stock; you can remove up to that.`);
      }
      if (changeAmount > 0 && !stockReason.trim()) {
        return setError(`Pick or type why stock is being ${stockAction === 'add' ? 'added' : 'removed'}.`);
      }
    }
    if (Number.isNaN(parsedThreshold) || parsedThreshold < 0) {
      return setError('Low stock threshold must be 0 or greater.');
    }
    if (needsExpiration && !expirationDate) {
      return setError(`Expiration date is required for ${categorySchema?.label ?? 'this category'} items.`);
    }
    const supplierProblem = SUPPLIER_RULE.error(trimmedSupplier, { required: true });
    if (supplierProblem) return setError(supplierProblem);
    const quantityProblem = numberError('Stock', String(Number.isNaN(parsedQty) ? 0 : parsedQty), { max: MAX_STOCK }) ?? numberError('Amount', String(changeAmount), { max: MAX_STOCK }) ?? numberError('Low stock threshold', String(parsedThreshold), { max: MAX_STOCK });
    if (quantityProblem) return setError(quantityProblem);
    const reasonProblem = freeText('Reason').error(stockReason, { max: 120 });
    if (reasonProblem) return setError(reasonProblem);
    if (needs('CONTAINER') && !containerType) return setError('Pick a container, or No container if it came loose.');
    // An expired supply is allowed (it is counted as expired), but only on purpose.
    if (
      expirationDate &&
      expirationDate < today &&
      expirationDate !== item?.rawExpiration &&
      !window.confirm('This expiration date has already passed, so the supply will count as expired. Save anyway?')
    ) {
      return;
    }

    // Only the levels and packaging this category and unit use are sent.
    const spec: ItemSpecPayload = {};
    for (const level of categoryLevels) spec[LEVEL_KEY[level.field]] = levels[level.field].trim() || null;
    if (needs('CONTAINER')) {
      spec.containerType = containerType || null;
      // Per piece sends "none", so an edit also drops a container saved before.
      spec.unitsPerContainer = inContainers ? parseNumber(unitsPerContainer) : null;
    }
    if (needs('CONTENT')) {
      spec.packageSize = parseNumber(packageSize);
      spec.packageSizeUnit = packageSizeUnit || null;
    }
    if (needs('PIECES_PER_UNIT')) spec.piecesPerUnit = parseNumber(piecesPerUnit);
    if (needs('SIZE')) spec.size = size || null;
    if (needs('DIMENSIONS')) {
      spec.widthMeters = parseNumber(widthMeters);
      spec.lengthMeters = parseNumber(lengthMeters);
    }

    setSaving('save');
    setError(null);
    try {
      if (item) {
        await updateInventoryItem(item.backendId, {
          ...spec,
          category,
          name: trimmedName,
          unit,
          lowStockThreshold: parsedThreshold,
          expirationDate: expirationDate || null,
          supplier: trimmedSupplier,
        });
        if (changeAmount > 0) {
          await adjustInventoryStock(item.backendId, {
            adjustmentQuantity: stockAction === 'add' ? changeAmount : -changeAmount,
            remarks: stockReason.trim(),
          });
        }
      } else {
        await createInventoryItem({
          ...spec,
          category,
          name: trimmedName,
          quantity: parsedQty,
          quantityUnit: 'BASE_UNIT',
          unit,
          lowStockThreshold: parsedThreshold,
          expirationDate: expirationDate || null,
          supplier: trimmedSupplier,
        });
      }
      toast(item ? `Changes to ${trimmedName} saved` : `${trimmedName} added (${parsedQty.toLocaleString()} ${unitLabel})`);
      onSaved();
      onClose();
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setSaving(null);
    }
  };

  const handleArchive = async () => {
    if (!item) return;
    setSaving('archive');
    setError(null);
    try {
      await archiveItem(item.backendId);
      const id = item.backendId;
      toast(`${item.name} archived`, {
        action: {
          label: 'Undo',
          onClick: async () => {
            await restoreInventoryItem(id);
            onSaved();
          },
        },
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setSaving(null);
    }
  };

  const containerName = inContainers ? containerType : 'container';

  const unitLabel = unit || 'units';

  /**
   * Number box with its unit written inside on the right (e.g. "24 | cans"). Whole numbers only unless step is
   * "any"; the numeric keypad opens on phones, and the text is selected on focus so it can be typed over.
   */
  const numberInput = (
    value: string,
    onChange: (next: string) => void,
    placeholder: string,
    step = '1',
    suffix?: string,
  ) => (
    <span className="relative block">
      <input
        type="number"
        min={0}
        step={step}
        inputMode={step === '1' ? 'numeric' : 'decimal'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => e.target.select()}
        // Letters and signs (e, +, -) are never valid here; whole-number boxes also refuse a decimal point.
        onKeyDown={(e) => {
          if (['e', 'E', '+', '-'].includes(e.key) || (step === '1' && e.key === '.')) e.preventDefault();
        }}
        placeholder={placeholder}
        className={`${INPUT_BOX} ${suffix ? 'pr-20' : ''} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
      />
      {suffix && (
        <span className="pointer-events-none absolute top-1/2 right-4 max-w-16 -translate-y-1/2 truncate text-subtitle font-medium text-legend-ink/55">
          {suffix}
        </span>
      )}
    </span>
  );

  // Adding stock that comes in containers: full containers plus any loose units, shown as one total.
  const countByContainer = !item && inContainers;
  const fullContainers = parseNumber(quantity) ?? 0;
  const perContainer = parseNumber(unitsPerContainer) ?? 0;
  const looseCount = parseNumber(looseUnits) ?? 0;
  const totalUnits = countByContainer ? fullContainers * perContainer + looseCount : (parseNumber(quantity) ?? 0);

  /** Stock quantity: number of containers when adding container stock, otherwise single units. */
  const stockQuantityField = item ? (
    // Edit Item: stock is added or removed with a reason, so the Stock Log says why it changed.
    <>
      <FormField label="Current stock" control={false}>
        <output className={`${INPUT_BOX} flex items-center justify-between bg-navy/5 font-bold text-legend-ink`}>
          <span>{item.quantity.toLocaleString()}</span>
          <span className="text-subtitle font-medium text-legend-ink/55">{unitLabel}</span>
        </output>
      </FormField>
      <FormField label="Change stock">
        <SelectPicker value={stockAction} onChange={(v) => setStockAction(v as 'add' | 'remove')}>
          <option value="add">Add stock</option>
          <option value="remove">Remove stock</option>
        </SelectPicker>
      </FormField>
      <FormField label={stockAction === 'add' ? 'Amount to add' : 'Amount to remove'}>
        {numberInput(stockAmount, setStockAmount, '0', '1', unitLabel)}
      </FormField>
      <FormField label="Reason" required={Number(stockAmount) > 0}>
        <ComboPicker
          value={stockReason}
          onChange={(next) => setStockReason(freeText('Reason').format(next).slice(0, 120))}
          options={stockAction === 'add' ? ADD_REASONS : REMOVE_REASONS}
          placeholder="Select or type a reason"
        />
      </FormField>
      {Number(stockAmount) > 0 && (
        <p className="sm:col-span-2 -mt-2 text-caption text-legend-ink/60">
          New stock: {item.quantity.toLocaleString()} {stockAction === 'add' ? '+' : '−'} {Number(stockAmount).toLocaleString()} ={' '}
          {Math.max(0, item.quantity + (stockAction === 'add' ? 1 : -1) * Number(stockAmount)).toLocaleString()} {unitLabel}
        </p>
      )}
    </>
  ) : (
    <FormField label={countByContainer ? `Number of ${containerName}` : 'Stock quantity'} required>
      {numberInput(quantity, setQuantity, '0', '1', countByContainer ? containerName : unitLabel)}
    </FormField>
  );

  return (
    <Modal onClose={onClose} canClose={confirmDiscard} labelledBy={TITLE_ID} tinted contained>
      {/* Full width on phones (the mobile Inventory pages use this form too); the design size from sm up. */}
      <div className="relative flex max-h-[94vh] w-177.5 max-w-[calc(100vw-1rem)] flex-col rounded-form bg-white px-4 pt-6 pb-5 sm:px-8.75 sm:pt-11.5 sm:pb-7.5">
        <ExitTab onExit={requestClose} className="absolute top-21.5 left-full max-sm:hidden" />
        <p className="text-body leading-tight font-bold text-legend-ink/57">INVENTORY RECORDS</p>
        <h2 id={TITLE_ID} className="font-heading text-display text-legend-ink">
          {item ? 'Edit Item' : 'Add new item'}
        </h2>

        {error && (
          <div role="alert" className="mt-3 rounded-info border border-red-300 bg-red-50 px-3 py-2 text-subtitle font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="mt-6 grid min-h-0 grid-cols-1 gap-x-7.5 gap-y-5 sm:grid-cols-2 overflow-y-auto px-1 pb-1">
          <FormField label="Category" required>
            <SelectPicker value={category} onChange={(v) => changeCategory(v as BackendItemCategory)}>
              {ITEM_GROUPS.map((g) => (
                <option key={g.backend} value={g.backend}>
                  {g.label}
                </option>
              ))}
            </SelectPicker>
          </FormField>
          {categoryLevels.map((level) => (
            <FormField key={level.field} label={level.label}>
              <ComboPicker
                value={levels[level.field]}
                onChange={(v) => changeLevel(level.field, v)}
                options={optionsFor(level.depth, level.parentDepth)}
                placeholder={`Select or type a ${level.label.toLowerCase()}`}
              />
            </FormField>
          ))}

          <div className="sm:col-span-2">
            <FormField label="Item name" required>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(ITEM_NAME_RULE.format(e.target.value))}
                maxLength={120}
                onBlur={() => setName((prev) => formatUniformName(prev))}
                placeholder="Enter item name"
                className={INPUT_BOX}
              />
            </FormField>
          </div>

          <FormField label="SKU Code">
            <input type="text" value={item?.sku ?? ''} disabled placeholder="Generated when saved" className={INPUT_BOX} />
          </FormField>
          <FormField label={needsExpiration ? 'Expiration Date' : 'Expiration Date (optional)'} required={needsExpiration}>
            <span className="relative block">
              <input
                ref={dateRef}
                type="date"
                required={needsExpiration}
                value={expirationDate}
                onChange={(e) => setExpirationDate(e.target.value)}
                className={`${INPUT_BOX} pr-10 [&::-webkit-calendar-picker-indicator]:hidden`}
              />
              {/* The calendar icon opens the browser's date picker. */}
              <button
                type="button"
                aria-label="Set expiration date"
                title="Set expiration date"
                onClick={() => {
                  const input = dateRef.current;
                  if (!input) return;
                  input.focus();
                  input.showPicker?.();
                }}
                className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full hover:bg-navy/10"
              >
                <img src={calendarIcon} alt="" className="size-4.5" />
              </button>
            </span>
            {expirationDate && expirationDate < today && (
              <span role="status" className="text-caption font-semibold text-red-700">
                This date has passed; the supply will count as expired.
              </span>
            )}
          </FormField>

          {/* Container comes first: stock usually arrives as boxes or packs, then the unit inside them. */}
          {needs('CONTAINER') && (
            <FormField label="Container" required>
              <SelectPicker value={containerType} onChange={setContainerType}>
                <option value="">Select a container</option>
                <option value={PER_PIECE}>No container</option>
                {rule?.containerTypes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </SelectPicker>
            </FormField>
          )}
          {/* With a container, the amount of stock sits beside it. */}
          {needs('CONTAINER') && stockQuantityField}
          <FormField label="Unit" required>
            <SelectPicker value={unit} onChange={setUnit} disabled={riceBySack}>
              {unitChoices.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </SelectPicker>
          </FormField>
          {inContainers && (
            <FormField label={`${unitLabel} per ${containerName}`} required={countByContainer}>
              {numberInput(unitsPerContainer, setUnitsPerContainer, 'e.g. 24', '1', unitLabel)}
            </FormField>
          )}
          {countByContainer && (
            <>
              <FormField label={`Loose ${unitLabel} (optional)`}>
                {numberInput(looseUnits, setLooseUnits, '0', '1', unitLabel)}
              </FormField>
              {/* Read-only result of the boxes above, so the stock being added is never a guess. */}
              <FormField label="Total stock">
                <output
                  aria-live="polite"
                  className={`${INPUT_BOX} flex items-center justify-between bg-navy/5 font-bold text-legend-ink`}
                >
                  <span>{totalUnits.toLocaleString()}</span>
                  <span className="text-subtitle font-medium text-legend-ink/55">{unitLabel}</span>
                </output>
              </FormField>
              <p className="sm:col-span-2 -mt-2 text-caption text-legend-ink/60">
                {fullContainers} {containerName} × {perContainer} {unitLabel}
                {looseCount > 0 ? ` + ${looseCount} loose` : ''} = {totalUnits.toLocaleString()} {unitLabel}
              </p>
            </>
          )}
          {needs('CONTENT') && (
            <FormField label={rule?.contentLabel ?? 'Content per unit'}>
              <span className="flex gap-2">
                {numberInput(packageSize, setPackageSize, 'e.g. 150', 'any')}
                <span className="w-28 shrink-0">
                  <SelectPicker value={packageSizeUnit} onChange={setPackageSizeUnit}>
                    <option value="">Unit</option>
                    {rule?.contentUnits.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </SelectPicker>
                </span>
              </span>
            </FormField>
          )}
          {needs('PIECES_PER_UNIT') && (
            <FormField label={`Pieces per ${unit || 'unit'}`}>{numberInput(piecesPerUnit, setPiecesPerUnit, 'e.g. 10')}</FormField>
          )}
          {needs('SIZE') && (
            <FormField label="Size">
              <SelectPicker value={size} onChange={setSize}>
                <option value="">Select a size</option>
                {schema?.clothingSizes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </SelectPicker>
            </FormField>
          )}
          {needs('DIMENSIONS') && (
            <>
              <FormField label="Width (m)">{numberInput(widthMeters, setWidthMeters, 'e.g. 4', 'any')}</FormField>
              <FormField label="Length (m)">{numberInput(lengthMeters, setLengthMeters, 'e.g. 6', 'any')}</FormField>
            </>
          )}

          {!needs('CONTAINER') && stockQuantityField}
          <FormField label="Low stock threshold" required>
            {numberInput(lowStockThreshold, setLowStockThreshold, '10', '1', unitLabel)}
          </FormField>

          <div className="sm:col-span-2">
            <FormField label="Supplier" required>
              <ComboPicker value={supplier} onChange={(next) => setSupplier(SUPPLIER_RULE.format(next).slice(0, 120))} options={SUPPLIER_SUGGESTIONS} placeholder="Select or type a supplier" />
            </FormField>
          </div>
          <p className="sm:col-span-2 -mt-2 text-caption text-legend-ink/60">
            <span className="text-red-600">*</span> Required.             The threshold applies to the whole product (all its supplies and brands). Adding the same product from
            the same supplier with the same expiration date adds to its existing row.
          </p>
        </div>

        <div className="mt-7 flex gap-3 sm:gap-4.25">
          {/* Phones have no side Exit tab, so they get a Cancel button. */}
          <Button variant="plain" size="form" onClick={requestClose} className="min-w-0 flex-1 rounded-field border border-black/17 bg-white shadow-raised sm:hidden">
            Cancel
          </Button>
          {item && (
            <Button
              variant="plain"
              size="form"
              disabled={saving !== null}
              onClick={handleArchive}
              className="min-w-0 flex-1 rounded-field sm:w-66.5 sm:flex-none sm:shrink-0 border-[1.5px]! border-archive-border! bg-white text-archive-ink! shadow-raised hover:bg-red-50"
            >
              {saving === 'archive' ? 'Archiving...' : 'Archive'}
            </Button>
          )}
          <Button
            variant="navy"
            size="form"
            disabled={saving !== null || !schema}
            className="min-w-0 flex-1 rounded-field"
            onClick={handleSubmit}
          >
            {saving === 'save' ? 'Saving...' : item ? 'Save Changes' : 'Add item'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
