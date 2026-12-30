"use client";

import { useState } from "react";
import { useLang } from "../../lib/i18n";
import type { BlockTypeId } from "./types";
import { BLOCK_CATEGORIES, BLOCK_CATALOG, getCatalogItem, type BlockCategory } from "./block-catalog";
import styles from "./BlocksTypePicker.module.css";

export default function BlocksTypePicker({ selected, onSelect }: {
  selected: BlockTypeId;
  onSelect: (type: BlockTypeId) => void;
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<BlockCategory>("materials");
  const current = getCatalogItem(selected);
  const items = BLOCK_CATALOG.filter(item => item.category === category);

  return <div className={styles.root}>
    <button type="button" className={styles.trigger} aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <span className={styles.swatch} style={{ backgroundColor: current.color }} />
      <span className={styles.triggerLabel}>{t("blocksType")}: {t(current.label)}</span>
    </button>
    {open && <section className={styles.panel} aria-label={t("blocksType")}>
      <header className={styles.header}>
        <h2>{t("blocksType")}</h2>
        <button type="button" className={styles.close} aria-label={t("close")} onClick={() => setOpen(false)}>×</button>
      </header>
      <nav className={styles.categories} aria-label={t("blockCategories")}>
        {BLOCK_CATEGORIES.map(item => <button type="button" key={item.id}
          className={category === item.id ? styles.categoryActive : ""}
          onClick={() => setCategory(item.id)}>{t(item.label)}</button>)}
      </nav>
      <div className={styles.items}>
        {items.map(item => <button type="button" key={item.id}
          className={`${styles.item} ${item.id === selected ? styles.itemActive : ""}`}
          onClick={() => { onSelect(item.id); setOpen(false); }}>
          <span className={`${styles.preview} ${styles[item.texture]}`} style={{ backgroundColor: item.color }} aria-hidden="true">
            <i />
          </span>
          <span>{t(item.label)}</span>
        </button>)}
      </div>
    </section>}
  </div>;
}
