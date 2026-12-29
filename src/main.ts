/**
 * ============================================================================
 *  SUFRA MENU APPLICATION CONTROLLER (100% Data-Driven from menuConfig.ts)
 *  Zero hardcoded dishes or menu items live in this module.
 * ============================================================================
 */

import './styles.css';
import {
  CATEGORIES,
  MENU_ITEMS,
  RESTAURANT_CONFIG,
  type Category,
  type DishSlot,
  type MenuItem,
} from './data/menuConfig';
import { createDishPlateCanvas, createImagePlateCanvas } from './engine/textures';
import {
  SufraWebGLEngine,
  type PlateInputDef,
  type PlateLayoutPosition,
  type TableLayoutSpec,
} from './engine/webglEngine';

interface CartRow {
  key: string;
  itemId: string;
  name: string;
  variantLabel: string;
  unitPrice: number;
  qty: number;
}

interface ComputedLayout extends TableLayoutSpec {
  scrollHeightPx: number;
  worldUnitsPerPx: number;
}

function ensureAllCategory(cats: Category[]): Category[] {
  if (cats.length === 0) return [];
  if (cats.some((c) => c.id === 'all')) return cats.slice();
  return [{ id: 'all', label: 'الكل' }, ...cats];
}

function applyTheme(): void {
  const tc = RESTAURANT_CONFIG.themeColors;
  const root = document.documentElement.style;
  root.setProperty('--accent-yellow', tc.accentYellow);
  root.setProperty('--accent-yellow-hover', tc.accentYellowHover);
  root.setProperty('--accent-dark-text', tc.accentDarkText);
  root.setProperty('--category-bar-bg', tc.categoryBarBg);
  root.setProperty('--pill-bg', tc.pillBg);

  document.title = `${RESTAURANT_CONFIG.name} — قائمة الطعام التفاعلية`;
  const nameEl = document.getElementById('restaurant-name');
  if (nameEl) nameEl.textContent = RESTAURANT_CONFIG.name;
}

function computeLayout(
  items: MenuItem[],
  width: number,
  height: number,
  fovRad: number,
  activeCategoryId: string
): ComputedLayout {
  const isMobile = width < 768 || width < height;
  const aspect = width / Math.max(1, height);
  const tanHalfFov = Math.tan(fovRad * 0.5);
  const positions: Record<string, PlateLayoutPosition> = {};

  const buckets: Record<DishSlot, MenuItem[]> = {
    hero: [],
    innerRight: [],
    innerLeft: [],
    outerRight: [],
    outerLeft: [],
  };
  for (const item of items) {
    buckets[item.slot].push(item);
  }

  if (!isMobile) {
    const breadPos = { x: 0.0, y: 0.02 };
    const breadRadius = 0.57;

    const heroCoords = [
      { x: +0.215, y: +0.238 },
      { x: -0.215, y: +0.238 },
      { x: -0.215, y: -0.196 },
      { x: +0.215, y: -0.196 },
    ];
    buckets.hero.forEach((item, i) => {
      const c = heroCoords[i % heroCoords.length];
      positions[item.id] = { x: c.x, y: c.y, radius: 0.16, visible: i < 4 };
    });

    const innerY = [+0.45, +0.02, -0.41];
    const innerXMag = [0.82, 0.87, 0.82];
    buckets.innerRight.forEach((item, i) => {
      const y = innerY[i] ?? -0.41 - (i - 2) * 0.36;
      const x = innerXMag[i] ?? 0.82;
      positions[item.id] = { x: +x, y, radius: 0.132, visible: i < 3 };
    });
    buckets.innerLeft.forEach((item, i) => {
      const y = innerY[i] ?? -0.41 - (i - 2) * 0.36;
      const x = innerXMag[i] ?? 0.82;
      positions[item.id] = { x: -x, y, radius: 0.132, visible: i < 3 };
    });

    const outerY = [+0.58, +0.3, +0.02, -0.26, -0.54];
    const outerXMag = [1.18, 1.24, 1.26, 1.24, 1.18];
    buckets.outerRight.forEach((item, i) => {
      const y = outerY[i] ?? -0.54 - (i - 4) * 0.28;
      const x = outerXMag[i] ?? 1.18;
      positions[item.id] = { x: +x, y, radius: 0.088, visible: i < 5 };
    });
    buckets.outerLeft.forEach((item, i) => {
      const y = outerY[i] ?? -0.54 - (i - 4) * 0.28;
      const x = outerXMag[i] ?? 1.18;
      positions[item.id] = { x: -x, y, radius: 0.088, visible: i < 5 };
    });

    const requiredHalfW = 1.46;
    const requiredHalfH = 0.91;
    const zForH = requiredHalfH / tanHalfFov;
    const zForW = requiredHalfW / aspect / tanHalfFov;
    const baseCamZ = Math.max(zForH, zForW);

    return {
      isMobile: false,
      baseCamZ,
      breadPos,
      breadRadius,
      positions,
      scrollHeightPx: height,
      worldUnitsPerPx: (2 * baseCamZ * tanHalfFov) / Math.max(1, height),
    };
  }

  // Mobile portrait layout
  const visibleHalfW = 0.62;
  const visibleHalfH = visibleHalfW / Math.max(0.32, aspect);
  const baseCamZ = visibleHalfH / tanHalfFov;
  const worldUnitsPerPx = (2 * visibleHalfH) / Math.max(1, height);

  const topSafeWorld = 128 * worldUnitsPerPx;
  const breadRadius = 0.48;
  const breadCenterY = visibleHalfH - topSafeWorld - breadRadius - 0.05;
  const breadPos = { x: 0.0, y: breadCenterY };

  const mHeroCoords = [
    { x: +0.18, y: breadCenterY + 0.195 },
    { x: -0.18, y: breadCenterY + 0.195 },
    { x: -0.18, y: breadCenterY - 0.175 },
    { x: +0.18, y: breadCenterY - 0.175 },
  ];
  buckets.hero.forEach((item, i) => {
    const c = mHeroCoords[i % mHeroCoords.length];
    positions[item.id] = { x: c.x, y: c.y, radius: 0.135, visible: i < 4 };
  });

  const gridItems = [
    ...buckets.innerRight,
    ...buckets.innerLeft,
    ...buckets.outerRight,
    ...buckets.outerLeft,
  ];
  const orderedGrid =
    activeCategoryId && activeCategoryId !== 'all'
      ? [
          ...gridItems.filter((it) => it.categoryId === activeCategoryId),
          ...gridItems.filter((it) => it.categoryId !== activeCategoryId),
        ]
      : gridItems;

  const gridStartY = breadCenterY - breadRadius - 0.34;
  const colX = [+0.275, -0.275];
  const rowStep = 0.47;
  let lowestY = breadCenterY - breadRadius - 0.2;

  orderedGrid.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const y = gridStartY - row * rowStep;
    const isOuter = item.slot === 'outerRight' || item.slot === 'outerLeft';
    const radius = isOuter ? 0.128 : 0.148;
    positions[item.id] = { x: colX[col], y, radius, visible: true };
    lowestY = Math.min(lowestY, y - radius - 0.24);
  });

  const totalWorldH = Math.max(2 * visibleHalfH, visibleHalfH - lowestY + 0.18);
  const scrollHeightPx = Math.max(height, Math.ceil(totalWorldH / worldUnitsPerPx));

  return {
    isMobile: true,
    baseCamZ,
    breadPos,
    breadRadius,
    positions,
    scrollHeightPx,
    worldUnitsPerPx,
  };
}

function assignIntroDelays(items: MenuItem[]): Record<string, number> {
  const slotCounters: Record<DishSlot, number> = {
    hero: 0,
    innerRight: 0,
    innerLeft: 0,
    outerRight: 0,
    outerLeft: 0,
  };
  const delays: Record<string, number> = {};
  for (const item of items) {
    const idx = slotCounters[item.slot];
    slotCounters[item.slot] = idx + 1;
    if (item.slot === 'hero') {
      delays[item.id] = 0.38 + idx * 0.11;
    } else if (item.slot === 'innerRight' || item.slot === 'innerLeft') {
      delays[item.id] = 0.86 + idx * 0.1;
    } else {
      delays[item.id] = 1.06 + idx * 0.08;
    }
  }
  return delays;
}

function mustGetEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required DOM element #${id}`);
  return el as T;
}

function bootstrap(): void {
  applyTheme();

  const categories = ensureAllCategory(CATEGORIES);
  const items = MENU_ITEMS;
  const itemMap = new Map<string, MenuItem>(items.map((it) => [it.id, it]));
  const categoryMap = new Map<string, string>(categories.map((c) => [c.id, c.label]));
  const currency = RESTAURANT_CONFIG.currency;

  const canvas = mustGetEl<HTMLCanvasElement>('sufra-canvas');
  const mobileScrollLayer = mustGetEl<HTMLDivElement>('mobile-scroll-layer');
  const mobileScrollSpacer = mustGetEl<HTMLDivElement>('mobile-scroll-spacer');
  const labelsLayer = mustGetEl<HTMLDivElement>('plate-labels-layer');
  const brandHomeBtn = mustGetEl<HTMLButtonElement>('brand-home-btn');
  const backBtn = mustGetEl<HTMLButtonElement>('back-to-table-btn');
  const backBtnText = mustGetEl<HTMLSpanElement>('back-pill-text');
  const cartPillBtn = mustGetEl<HTMLButtonElement>('cart-pill-btn');
  const cartPillLabel = mustGetEl<HTMLSpanElement>('cart-pill-label');

  const desktopCatBar = mustGetEl<HTMLElement>('desktop-category-bar');
  const desktopCatPills = mustGetEl<HTMLDivElement>('desktop-category-pills');
  const mobileCatBar = mustGetEl<HTMLElement>('mobile-category-bar');
  const mobileCatScroll = mustGetEl<HTMLDivElement>('mobile-category-scroll');

  const detailOverlay = mustGetEl<HTMLElement>('dish-detail-overlay');
  const detailScrim = mustGetEl<HTMLDivElement>('detail-scrim');
  const detailCatTag = mustGetEl<HTMLSpanElement>('detail-category-tag');
  const detailTitle = mustGetEl<HTMLHeadingElement>('detail-title');
  const detailPrice = mustGetEl<HTMLSpanElement>('detail-price');
  const detailCurrency = mustGetEl<HTMLSpanElement>('detail-currency');
  const detailVariants = mustGetEl<HTMLDivElement>('detail-variants');
  const detailAddBtn = mustGetEl<HTMLButtonElement>('detail-add-btn');
  const detailAddLabel = detailAddBtn.querySelector<HTMLSpanElement>('.detail-add-label')!;

  const cartBackdrop = mustGetEl<HTMLDivElement>('cart-backdrop');
  const cartSheet = mustGetEl<HTMLElement>('cart-sheet');
  const cartCloseBtn = mustGetEl<HTMLButtonElement>('cart-close-btn');
  const cartItemsList = mustGetEl<HTMLDivElement>('cart-items-list');
  const cartSheetFooter = mustGetEl<HTMLDivElement>('cart-sheet-footer');
  const cartTotalValue = mustGetEl<HTMLSpanElement>('cart-total-value');
  const submitOrderBtn = mustGetEl<HTMLButtonElement>('submit-order-btn');

  const confirmCard = mustGetEl<HTMLDivElement>('confirmation-card');
  const confirmDoneBtn = mustGetEl<HTMLButtonElement>('confirm-done-btn');

  detailCurrency.textContent = currency;

  const state = {
    activeCategoryId: 'all',
    selectedItemId: null as string | null,
    selectedVariantId: null as string | null,
    cart: [] as CartRow[],
    isCartOpen: false,
    isOrderConfirmed: false,
    isMobile: false,
    worldUnitsPerPx: 0.002,
    thumbs: new Map<string, string>(),
    fallbackThumbs: new Map<string, string>(),
    labelEls: new Map<string, HTMLButtonElement>(),
    addFlashTimer: null as number | null,
  };

  let engine: SufraWebGLEngine;
  try {
    engine = new SufraWebGLEngine(canvas, RESTAURANT_CONFIG.themeColors);
  } catch (err) {
    console.error(err);
    document.body.innerHTML =
      '<div style="display:grid;place-items:center;height:100vh;padding:24px;text-align:center;font-family:Cairo,sans-serif;">' +
      '<div><h2>تعذر تشغيل محرك WebGL</h2><p>يرجى فتح الصفحة في متصفح حديث يدعم WebGL.</p></div></div>';
    return;
  }

  const introDelays = assignIntroDelays(items);
  const initialLayout = computeLayout(
    items,
    window.innerWidth,
    window.innerHeight,
    engine.fovRad,
    state.activeCategoryId
  );

  // Build instant procedural fallback canvases so Frame 0 renders immediately with zero empty holes
  const plateDefs: PlateInputDef[] = items.map((item) => {
    const plateCanvas = createDishPlateCanvas(item, 512);
    const fallbackUrl = plateCanvas.toDataURL('image/png');
    state.fallbackThumbs.set(item.id, fallbackUrl);
    state.thumbs.set(item.id, item.image || fallbackUrl);
    const pos = initialLayout.positions[item.id] ?? { x: 0, y: 0, radius: 0.14 };
    return {
      id: item.id,
      slot: item.slot,
      categoryId: item.categoryId,
      introDelay: introDelays[item.id] ?? 0.8,
      canvas: plateCanvas,
      x: pos.x,
      y: pos.y,
      radius: pos.radius,
    };
  });

  engine.setPlates(plateDefs);

  // Load photorealistic WebP scene assets (tablecloth & Tamees bread) with high priority
  const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
  const loadSceneImage = (src: string, highPriority: boolean, onReady: (img: HTMLImageElement) => void, onFail?: () => void) => {
    if (!src) return;
    const img = new Image();
    img.decoding = 'async';
    if (highPriority && 'fetchPriority' in img) {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'high';
    }
    if (isHttp || /^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => onReady(img);
    img.onerror = () => {
      if (onFail) onFail();
    };
    img.src = src;
  };

  if (RESTAURANT_CONFIG.assets?.tablecloth) {
    loadSceneImage(RESTAURANT_CONFIG.assets.tablecloth, true, (img) => {
      try {
        engine.updateClothTexture(img);
      } catch (err) {
        console.warn('Fallback to procedural tablecloth:', err);
      }
    });
  }

  if (RESTAURANT_CONFIG.assets?.flatbread) {
    loadSceneImage(RESTAURANT_CONFIG.assets.flatbread, true, (img) => {
      try {
        engine.updateBreadTexture(img);
      } catch (err) {
        console.warn('Fallback to procedural flatbread:', err);
      }
    });
  }

  // Upgrade every dish seamlessly to its photorealistic WebP overhead photograph
  for (const item of items) {
    if (!item.image) continue;
    loadSceneImage(
      item.image,
      item.slot === 'hero',
      (img) => {
        try {
          if (item.imagePreframed) {
            engine.updatePlateTexture(item.id, img);
            state.thumbs.set(item.id, item.image);
          } else {
            const plateCanvas = createImagePlateCanvas(img, item.slot, item.visual?.vessel, 512);
            engine.updatePlateTexture(item.id, plateCanvas);
            try {
              state.thumbs.set(item.id, plateCanvas.toDataURL('image/png'));
            } catch {
              state.thumbs.set(item.id, item.image);
            }
          }
          if (state.isCartOpen) renderCartDrawer();
        } catch (texErr) {
          console.warn('Fallback to procedural plate for', item.id, texErr);
          const fb = state.fallbackThumbs.get(item.id);
          if (fb) state.thumbs.set(item.id, fb);
        }
      },
      () => {
        // onError fallback: keep procedural culinary texture & thumbnail, zero broken images
        const fb = state.fallbackThumbs.get(item.id);
        if (fb) state.thumbs.set(item.id, fb);
      }
    );
  }

  function createPlateLabels(): void {
    labelsLayer.innerHTML = '';
    state.labelEls.clear();

    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'plate-label-pill';
      if (item.slot === 'hero') btn.classList.add('is-hero');
      if (item.slot === 'outerRight' || item.slot === 'outerLeft') {
        btn.classList.add('is-compact');
      }
      btn.dataset.id = item.id;

      const nameSpan = document.createElement('span');
      nameSpan.className = 'plate-label-name';
      nameSpan.textContent = item.name;

      const priceSpan = document.createElement('span');
      priceSpan.className = 'plate-label-price';
      const displayPrice =
        item.variants && item.variants.length > 0 ? item.variants[0].price : item.basePrice;
      priceSpan.textContent = `${displayPrice}`;

      btn.appendChild(nameSpan);
      btn.appendChild(priceSpan);

      btn.addEventListener('pointerenter', () => {
        if (!state.isMobile && !state.selectedItemId) {
          engine.setHoverPlate(item.id);
        }
      });
      btn.addEventListener('pointerleave', () => {
        if (!state.isMobile && engine.hoveredId === item.id) {
          engine.setHoverPlate(null);
        }
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openDishDetail(item.id);
      });

      labelsLayer.appendChild(btn);
      state.labelEls.set(item.id, btn);
    }
  }

  function renderCategoryBars(): void {
    desktopCatPills.innerHTML = '';
    mobileCatScroll.innerHTML = '';

    if (categories.length === 0) {
      desktopCatBar.style.display = 'none';
      mobileCatBar.style.display = 'none';
      return;
    }

    desktopCatBar.style.display = '';
    mobileCatBar.style.display = '';

    for (const cat of categories) {
      const makePill = () => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'category-pill';
        if (cat.id === state.activeCategoryId) btn.classList.add('is-active');
        btn.textContent = cat.label;
        btn.dataset.catId = cat.id;
        btn.addEventListener('click', () => selectCategory(cat.id));
        return btn;
      };
      desktopCatPills.appendChild(makePill());
      mobileCatScroll.appendChild(makePill());
    }
  }

  function selectCategory(catId: string): void {
    state.activeCategoryId = catId;
    engine.setCategoryFilter(catId);

    document.querySelectorAll<HTMLButtonElement>('.category-pill').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.catId === catId);
    });

    if (state.isMobile) {
      updateResponsiveLayout();
      if (catId !== 'all') {
        mobileScrollLayer.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }

  function updateResponsiveLayout(): void {
    engine.resize();
    const layout = computeLayout(
      items,
      window.innerWidth,
      window.innerHeight,
      engine.fovRad,
      state.activeCategoryId
    );

    state.isMobile = layout.isMobile;
    state.worldUnitsPerPx = layout.worldUnitsPerPx;
    document.body.classList.toggle('is-mobile', layout.isMobile);
    backBtnText.textContent = layout.isMobile ? 'رجوع' : 'السفرة كاملة';

    mobileScrollSpacer.style.height = `${layout.scrollHeightPx}px`;
    if (!layout.isMobile) {
      mobileScrollLayer.scrollTop = 0;
      engine.setMobileScrollY(0);
    } else {
      engine.setMobileScrollY(mobileScrollLayer.scrollTop * state.worldUnitsPerPx);
    }

    engine.applyLayout(layout);
  }

  engine.onFrameCallback = (plates) => {
    const vw = engine.width;
    const vh = engine.height;
    const isDetailOpen = Boolean(state.selectedItemId);

    for (const p of plates) {
      const el = state.labelEls.get(p.id);
      if (!el) continue;

      const visible =
        !isDetailOpen &&
        p.visibleInLayout &&
        p.effectiveOpacity > 0.08 &&
        p.screenX > -120 &&
        p.screenX < vw + 120 &&
        p.screenY > -80 &&
        p.screenY < vh + 80;

      if (!visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      const labelY = p.screenY + p.screenRadius + (p.isHero ? 6 : 5);
      const alpha = Math.max(0, Math.min(1, p.effectiveOpacity * (1 - p.dim * 0.65)));

      el.style.transform = `translate3d(${p.screenX.toFixed(1)}px, ${labelY.toFixed(1)}px, 0) translate(-50%, 0)`;
      el.style.opacity = alpha.toFixed(3);
      el.style.pointerEvents = !state.isMobile && alpha > 0.35 ? 'auto' : 'none';
      el.classList.toggle('is-hovered', engine.hoveredId === p.id);
    }
  };

  function getActiveItemAndPrice(): {
    item: MenuItem;
    variantId: string;
    variantLabel: string;
    price: number;
  } | null {
    if (!state.selectedItemId) return null;
    const item = itemMap.get(state.selectedItemId);
    if (!item) return null;
    if (item.variants && item.variants.length > 0) {
      const variant =
        item.variants.find((v) => v.id === state.selectedVariantId) ?? item.variants[0];
      return {
        item,
        variantId: variant.id,
        variantLabel: variant.label,
        price: variant.price,
      };
    }
    return {
      item,
      variantId: 'default',
      variantLabel: '',
      price: item.basePrice,
    };
  }

  function openDishDetail(itemId: string): void {
    const item = itemMap.get(itemId);
    if (!item) return;

    state.selectedItemId = itemId;
    state.selectedVariantId =
      item.variants && item.variants.length > 0 ? item.variants[0].id : null;

    detailTitle.textContent = item.name;
    const catLabel = categoryMap.get(item.categoryId);
    if (catLabel) {
      detailCatTag.textContent = catLabel;
      detailCatTag.hidden = false;
    } else {
      detailCatTag.hidden = true;
    }

    detailVariants.innerHTML = '';
    if (item.variants && item.variants.length > 0) {
      for (const v of item.variants) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'variant-pill';
        if (v.id === state.selectedVariantId) pill.classList.add('is-active');
        pill.textContent = v.label;
        pill.setAttribute('role', 'radio');
        pill.setAttribute('aria-checked', v.id === state.selectedVariantId ? 'true' : 'false');
        pill.addEventListener('click', () => selectVariant(v.id));
        detailVariants.appendChild(pill);
      }
    }

    updateDetailPrice(false);
    resetAddButtonVisual();

    document.body.classList.add('detail-open');
    detailOverlay.setAttribute('aria-hidden', 'false');
    backBtn.hidden = false;
    backBtnText.textContent = state.isMobile ? 'رجوع' : 'السفرة كاملة';
    engine.setHoverPlate(null);
    engine.setFocusedPlate(itemId);

    const initialVariant = item.variants?.find((v) => v.id === state.selectedVariantId);
    engine.setPlateTopping(itemId, initialVariant?.toppingEffect ?? 'none');
  }

  function selectVariant(variantId: string): void {
    if (!state.selectedItemId) return;
    const item = itemMap.get(state.selectedItemId);
    if (!item?.variants || item.variants.length === 0) return;

    // Clicking an already-active non-base add-on pill toggles cleanly back to base option
    let nextVariantId = variantId;
    if (state.selectedVariantId === variantId) {
      if (variantId !== item.variants[0].id) {
        nextVariantId = item.variants[0].id;
      } else {
        // Gentle spin nudge if tapping active base option
        engine.spinPlate(state.selectedItemId, Math.PI * 0.78);
        return;
      }
    }

    state.selectedVariantId = nextVariantId;
    const chosenVariant =
      item.variants.find((v) => v.id === nextVariantId) ?? item.variants[0];

    const pills = detailVariants.querySelectorAll<HTMLButtonElement>('.variant-pill');
    item.variants.forEach((v, idx) => {
      const isActive = v.id === nextVariantId;
      if (pills[idx]) {
        pills[idx].classList.toggle('is-active', isActive);
        pills[idx].setAttribute('aria-checked', isActive ? 'true' : 'false');
      }
    });

    // Smooth ~155deg rotational kick + live visual add-on / topping transition
    engine.spinPlate(state.selectedItemId, Math.PI * 0.86);
    engine.setPlateTopping(state.selectedItemId, chosenVariant.toppingEffect ?? 'none');
    updateDetailPrice(true);
  }

  function updateDetailPrice(animate: boolean): void {
    const active = getActiveItemAndPrice();
    if (!active) return;
    detailPrice.textContent = `${active.price}`;
    if (animate) {
      detailPrice.classList.remove('price-pop');
      void detailPrice.offsetWidth;
      detailPrice.classList.add('price-pop');
    }
  }

  function closeDishDetail(): void {
    if (!state.selectedItemId) return;
    const prevId = state.selectedItemId;
    state.selectedItemId = null;
    state.selectedVariantId = null;
    document.body.classList.remove('detail-open');
    detailOverlay.setAttribute('aria-hidden', 'true');
    detailScrim.classList.remove('is-plate-hover');
    backBtn.hidden = true;
    engine.setPlateTopping(prevId, 'none');
    engine.setFocusedPlate(null);
  }

  function resetAddButtonVisual(): void {
    if (state.addFlashTimer !== null) {
      window.clearTimeout(state.addFlashTimer);
      state.addFlashTimer = null;
    }
    detailAddBtn.classList.remove('added-flash');
    detailAddLabel.textContent = 'ضيفه للطلب';
  }

  function handleAddToCart(): void {
    const active = getActiveItemAndPrice();
    if (!active) return;

    const key = `${active.item.id}::${active.variantId}`;
    const existing = state.cart.find((row) => row.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({
        key,
        itemId: active.item.id,
        name: active.item.name,
        variantLabel: active.variantLabel,
        unitPrice: active.price,
        qty: 1,
      });
    }

    updateCartHeaderPill(true);

    detailAddBtn.classList.add('added-flash');
    detailAddLabel.textContent = 'تمت الإضافة ✓';
    if (state.addFlashTimer !== null) window.clearTimeout(state.addFlashTimer);
    state.addFlashTimer = window.setTimeout(resetAddButtonVisual, 850);
  }

  function getCartStats(): { count: number; total: number } {
    let count = 0;
    let total = 0;
    for (const row of state.cart) {
      count += row.qty;
      total += row.qty * row.unitPrice;
    }
    return { count, total };
  }

  function updateCartHeaderPill(bump: boolean): void {
    const { count, total } = getCartStats();
    if (count === 0) {
      cartPillLabel.textContent = 'طلبك فاضي';
      cartPillBtn.classList.remove('has-items');
    } else {
      cartPillLabel.textContent = `طلبك ${count} • ${total} ${currency}`;
      cartPillBtn.classList.add('has-items');
    }

    if (bump) {
      cartPillBtn.classList.remove('cart-bump');
      void cartPillBtn.offsetWidth;
      cartPillBtn.classList.add('cart-bump');
    }
  }

  function renderCartDrawer(): void {
    cartItemsList.innerHTML = '';
    const { count, total } = getCartStats();

    if (count === 0) {
      cartSheetFooter.hidden = true;
      const empty = document.createElement('div');
      empty.className = 'cart-empty-state';
      empty.innerHTML =
        '<p class="cart-empty-title">طلبك فاضي الحين</p>' +
        '<p class="cart-empty-sub">اختر أي طبق من السفرة عشان تضيفه لطلبك</p>';
      cartItemsList.appendChild(empty);
      return;
    }

    cartSheetFooter.hidden = false;
    cartTotalValue.textContent = `${total} ${currency}`;

    for (const row of state.cart) {
      const rowEl = document.createElement('div');
      rowEl.className = 'cart-row';

      const thumb = document.createElement('img');
      thumb.className = 'cart-row-thumb';
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      thumb.src = state.thumbs.get(row.itemId) ?? state.fallbackThumbs.get(row.itemId) ?? '';
      thumb.alt = row.name;
      thumb.onerror = () => {
        const fb = state.fallbackThumbs.get(row.itemId);
        if (fb && thumb.src !== fb) thumb.src = fb;
      };

      const info = document.createElement('div');
      info.className = 'cart-row-info';

      const nameEl = document.createElement('div');
      nameEl.className = 'cart-row-name';
      nameEl.textContent = row.name;
      info.appendChild(nameEl);

      if (row.variantLabel) {
        const varEl = document.createElement('div');
        varEl.className = 'cart-row-variant';
        varEl.textContent = row.variantLabel;
        info.appendChild(varEl);
      }

      const stepper = document.createElement('div');
      stepper.className = 'cart-stepper';

      const minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'stepper-btn';
      minusBtn.setAttribute('aria-label', 'تقليل الكمية');
      minusBtn.textContent = '−';
      minusBtn.addEventListener('click', () => changeCartQty(row.key, -1));

      const qtySpan = document.createElement('span');
      qtySpan.className = 'stepper-qty';
      qtySpan.textContent = `${row.qty}`;

      const plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'stepper-btn';
      plusBtn.setAttribute('aria-label', 'زيادة الكمية');
      plusBtn.textContent = '+';
      plusBtn.addEventListener('click', () => changeCartQty(row.key, +1));

      stepper.appendChild(minusBtn);
      stepper.appendChild(qtySpan);
      stepper.appendChild(plusBtn);

      const priceEl = document.createElement('div');
      priceEl.className = 'cart-row-price';
      priceEl.textContent = `${row.qty * row.unitPrice} ${currency}`;

      rowEl.appendChild(thumb);
      rowEl.appendChild(info);
      rowEl.appendChild(stepper);
      rowEl.appendChild(priceEl);
      cartItemsList.appendChild(rowEl);
    }
  }

  function changeCartQty(key: string, delta: number): void {
    const idx = state.cart.findIndex((r) => r.key === key);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    updateCartHeaderPill(false);
    renderCartDrawer();
  }

  function openCartDrawer(): void {
    state.isCartOpen = true;
    state.isOrderConfirmed = false;
    renderCartDrawer();
    cartBackdrop.classList.remove('is-confirmed');
    cartBackdrop.classList.add('is-open');
    cartBackdrop.setAttribute('aria-hidden', 'false');
    confirmCard.setAttribute('aria-hidden', 'true');
    document.body.classList.add('cart-open');
  }

  function closeCartDrawer(): void {
    state.isCartOpen = false;
    state.isOrderConfirmed = false;
    cartBackdrop.classList.remove('is-open', 'is-confirmed');
    cartBackdrop.setAttribute('aria-hidden', 'true');
    confirmCard.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cart-open');
  }

  function submitOrder(): void {
    if (getCartStats().count === 0) return;
    state.isOrderConfirmed = true;
    cartBackdrop.classList.add('is-confirmed');
    confirmCard.setAttribute('aria-hidden', 'false');
  }

  function resetAfterConfirmation(): void {
    state.cart = [];
    updateCartHeaderPill(false);
    closeCartDrawer();
    closeDishDetail();
    if (state.isMobile) {
      mobileScrollLayer.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // Pointer, hover, click & mobile scroll events
  let pointerDownX = 0;
  let pointerDownY = 0;
  let pointerMoved = false;

  function handleTablePointerMove(clientX: number, clientY: number): void {
    const nx = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = -((clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    engine.setPointerParallax(nx, ny);

    if (!state.isMobile && !state.selectedItemId && !state.isCartOpen) {
      const hitId = engine.hitTest(clientX, clientY);
      engine.setHoverPlate(hitId);
      canvas.classList.toggle('is-pointer', Boolean(hitId));
    } else {
      canvas.classList.remove('is-pointer');
    }
  }

  function handleTableTap(clientX: number, clientY: number): void {
    if (state.isCartOpen || state.selectedItemId) return;
    const hitId = engine.hitTest(clientX, clientY);
    if (hitId) openDishDetail(hitId);
  }

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      handleTablePointerMove(e.clientX, e.clientY);
    }
  });

  canvas.addEventListener('pointerleave', () => {
    engine.setHoverPlate(null);
    engine.setPointerParallax(0, 0);
    canvas.classList.remove('is-pointer');
  });

  canvas.addEventListener('pointerdown', (e) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    pointerMoved = false;
  });

  canvas.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) < 10) {
      handleTableTap(e.clientX, e.clientY);
    }
  });

  mobileScrollLayer.addEventListener(
    'scroll',
    () => {
      if (state.isMobile) {
        engine.setMobileScrollY(mobileScrollLayer.scrollTop * state.worldUnitsPerPx);
      }
    },
    { passive: true }
  );

  mobileScrollLayer.addEventListener('pointerdown', (e) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    pointerMoved = false;
  });

  mobileScrollLayer.addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 10) {
      pointerMoved = true;
    }
  });

  mobileScrollLayer.addEventListener('pointerup', (e) => {
    if (!pointerMoved) {
      handleTableTap(e.clientX, e.clientY);
    }
  });

  brandHomeBtn.addEventListener('click', () => {
    if (state.selectedItemId) closeDishDetail();
    if (state.activeCategoryId !== 'all') selectCategory('all');
    if (state.isMobile) {
      mobileScrollLayer.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  backBtn.addEventListener('click', closeDishDetail);
  detailScrim.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !state.selectedItemId) return;
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    engine.setPointerParallax(nx, ny);
    detailScrim.classList.toggle(
      'is-plate-hover',
      engine.isPointOnFocusedPlate(e.clientX, e.clientY)
    );
  });
  detailScrim.addEventListener('click', (e) => {
    if (state.selectedItemId && engine.isPointOnFocusedPlate(e.clientX, e.clientY)) {
      // Direct tap/click on zoomed plate triggers a smooth +360deg spring spin
      engine.spinPlate(state.selectedItemId, Math.PI * 2);
      return;
    }
    closeDishDetail();
  });
  detailAddBtn.addEventListener('click', handleAddToCart);

  cartPillBtn.addEventListener('click', openCartDrawer);
  cartCloseBtn.addEventListener('click', closeCartDrawer);
  submitOrderBtn.addEventListener('click', submitOrder);
  confirmDoneBtn.addEventListener('click', resetAfterConfirmation);
  confirmCard.addEventListener('click', (e) => {
    if (e.target === confirmCard) resetAfterConfirmation();
  });

  cartBackdrop.addEventListener('click', (e) => {
    if (e.target === cartBackdrop) {
      if (state.isOrderConfirmed) resetAfterConfirmation();
      else closeCartDrawer();
    }
  });

  cartSheet.addEventListener('click', (e) => e.stopPropagation());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.isOrderConfirmed) resetAfterConfirmation();
      else if (state.isCartOpen) closeCartDrawer();
      else if (state.selectedItemId) closeDishDetail();
    }
  });

  window.addEventListener('resize', updateResponsiveLayout);

  createPlateLabels();
  renderCategoryBars();
  updateCartHeaderPill(false);
  updateResponsiveLayout();

  engine.onIntroHudReady = () => {
    document.body.classList.add('hud-ready');
  };

  engine.startIntro();
  engine.start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
