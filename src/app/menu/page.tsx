'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import ChaiLoader from '@/components/ui/ChaiLoader';
import { FoodCard } from '../../components/ui/FoodCard';
import { fetchCategories, fetchMenuItems, submitOrder, fetchUpiConfig, CategoryDto, MenuItemDto, UpiConfigDto } from '../../services/api.client';
import { ASSETS } from '../../utils/supabaseAssets';

interface CartItem {
  id: string; // unique cart key: `${itemId}_${variantId || 'base'}`
  itemId: string;
  variantId?: string;
  variantName?: string;
  name: string;
  price: number;
  qty: number;
}

export default function MenuPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [items, setItems] = useState<MenuItemDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Zomato-Style Quick Filter State
  const [filterVegOnly, setFilterVegOnly] = useState<boolean>(false);
  const [filterBestseller, setFilterBestseller] = useState<boolean>(false);
  const [filterSpicy, setFilterSpicy] = useState<boolean>(false);
  const [filterUnder150, setFilterUnder150] = useState<boolean>(false);
  const [filterSortPrice, setFilterSortPrice] = useState<'NONE' | 'ASC' | 'DESC'>('NONE');
  const [isCategorySheetOpen, setIsCategorySheetOpen] = useState<boolean>(false);
  const [showScrollNavButton, setShowScrollNavButton] = useState<boolean>(false);

  // Cart state
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [modalStep, setModalStep] = useState<'CART' | 'CHECKOUT'>('CART');
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<{ orderNumber: string; paymentMode?: string; whatsAppUrl?: string | null } | null>(null);
  const [upiConfig, setUpiConfig] = useState<UpiConfigDto | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Load saved cart from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('cw_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          setCart(parsed);
        }
      }
    } catch {}
  }, []);

  // Sync cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('cw_cart', JSON.stringify(cart));
      window.dispatchEvent(new CustomEvent('cart-updated'));
    } catch {}
  }, [cart]);

  // Listen for open-cart event or ?cart=open URL parameter
  useEffect(() => {
    const handleOpenCart = () => {
      setIsCheckoutOpen(true);
      setModalStep('CART');
    };

    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      if (searchParams.get('cart') === 'open') {
        handleOpenCart();
        searchParams.delete('cart');
        const nextQs = searchParams.toString();
        window.history.replaceState(null, '', `${window.location.pathname}${nextQs ? `?${nextQs}` : ''}${window.location.hash}`);
      }
      window.addEventListener('open-cart', handleOpenCart);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('open-cart', handleOpenCart);
      }
    };
  }, []);

  // Category horizontal scroll controls
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkCategoryScroll = () => {
    const el = categoryScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 6);
  };

  useEffect(() => {
    checkCategoryScroll();
    window.addEventListener('resize', checkCategoryScroll);
    return () => window.removeEventListener('resize', checkCategoryScroll);
  }, [categories]);

  // Window scroll listener for floating Browse Menu button
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollNavButton(window.scrollY > 280);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollCategories = (direction: 'left' | 'right') => {
    const el = categoryScrollRef.current;
    if (!el) return;
    const distance = 260;
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth'
    });
    setTimeout(checkCategoryScroll, 320);
  };

  const handleSelectCategory = (catName: string, e?: React.MouseEvent<HTMLButtonElement>) => {
    setSelectedCategory(catName);
    if (e?.currentTarget) {
      e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    if (catName === 'All') {
      window.scrollTo({ top: 320, behavior: 'smooth' });
    } else {
      const secId = 'cat-sec-' + (catName.toLowerCase().replace(/[^a-z0-9]/g, '-'));
      const el = document.getElementById(secId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const [checkoutForm, setCheckoutForm] = useState<{
    name: string;
    phone: string;
    email: string;
    address: string;
    orderType: 'DIRECT_DELIVERY' | 'TAKEAWAY' | 'DINE_IN';
    paymentMode: 'CASH' | 'UPI';
    transactionRef: string;
    instructions: string;
  }>({
    name: '',
    phone: '',
    email: '',
    address: '',
    orderType: 'DIRECT_DELIVERY',
    paymentMode: 'CASH',
    transactionRef: '',
    instructions: ''
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, itms, upi] = await Promise.all([
        fetchCategories(),
        fetchMenuItems(),
        fetchUpiConfig().catch(() => null)
      ]);
      setCategories(cats);
      setItems(itms);
      if (upi) setUpiConfig(upi);
    } catch (err: any) {
      setError(err.message || 'Failed to connect to backend');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Auto-select and scroll to category from URL hash or ?category= query param (e.g. #moms-daawat, #thali)
  useEffect(() => {
    if (typeof window === 'undefined' || categories.length === 0) return;

    const syncCategoryFromUrl = () => {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      const searchParams = new URLSearchParams(window.location.search);
      const query = (searchParams.get('category') || hash).toLowerCase();
      if (!query) return;

      const normalizedQuery = query.replace(/-/g, ' ');
      const matched = categories.find(
        (c) =>
          c.slug.toLowerCase() === query ||
          c.name.toLowerCase().includes(query) ||
          c.name.toLowerCase().includes(normalizedQuery) ||
          (query === 'moms-daawat' && c.name.toLowerCase().includes('mom')) ||
          (query === 'thali' && c.name.toLowerCase().includes('thali'))
      );

      if (matched) {
        setSelectedCategory(matched.name);
        setTimeout(() => {
          const secId = 'cat-sec-' + matched.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
          const el = document.getElementById(secId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 120);
      }
    };

    syncCategoryFromUrl();
    window.addEventListener('hashchange', syncCategoryFromUrl);
    return () => window.removeEventListener('hashchange', syncCategoryFromUrl);
  }, [categories]);

  const handleAddToCart = (id: string, qty: number, variant?: any) => {
    const item = items.find((it) => it.id === id);
    if (!item) return;

    setCart((prev) => {
      const updated = { ...prev };

      // Case 1: Specific variant selected (e.g. from Customisation modal)
      if (variant) {
        const cartKey = `${item.id}_${variant.id || variant.name}`;
        const displayName = `${item.name} (${variant.name})`;
        const unitPrice = Number(variant.price);
        const existing = updated[cartKey];
        const nextQty = existing ? existing.qty + qty : qty;

        if (nextQty <= 0) {
          delete updated[cartKey];
        } else {
          updated[cartKey] = {
            id: cartKey,
            itemId: item.id,
            variantId: variant.id,
            variantName: variant.name,
            name: displayName,
            price: unitPrice,
            qty: nextQty
          };
        }
        return updated;
      }

      // Case 2: Action without explicit variant (e.g. clicking - on FoodCard)
      const matchingItems = Object.values(updated).filter((c) => c.itemId === item.id || c.id === item.id);

      if (matchingItems.length > 0 && matchingItems.some((c) => c.variantId || c.variantName)) {
        if (qty <= 0) {
          matchingItems.forEach((c) => delete updated[c.id]);
        } else {
          // Decrement the last added variant portion
          const lastVariant = matchingItems[matchingItems.length - 1];
          if (lastVariant.qty > 1) {
            updated[lastVariant.id] = { ...lastVariant, qty: lastVariant.qty - 1 };
          } else {
            delete updated[lastVariant.id];
          }
        }
        return updated;
      }

      // Case 3: Regular dish without variants
      if (qty <= 0) {
        delete updated[item.id];
      } else {
        updated[item.id] = {
          id: item.id,
          itemId: item.id,
          name: item.name,
          price: Number(item.base_price),
          qty
        };
      }
      return updated;
    });
  };

  const handleUpdateCartQty = (id: string, delta: number) => {
    setCart((prev) => {
      const existing = prev[id];
      if (!existing) return prev;
      const nextQty = existing.qty + delta;
      const updated = { ...prev };
      if (nextQty <= 0) {
        delete updated[id];
      } else {
        updated[id] = { ...existing, qty: nextQty };
      }
      return updated;
    });
  };

  const handleRemoveCartItem = (id: string) => {
    setCart((prev) => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });
  };

  const handleClearCart = () => {
    if (confirm('Are you sure you want to clear your cart?')) {
      setCart({});
      try {
        localStorage.removeItem('cw_cart');
      } catch {}
    }
  };

  const totalCartCount = useMemo(() => {
    return Object.values(cart).reduce((sum, item) => sum + item.qty, 0);
  }, [cart]);

  const totalCartPrice = useMemo(() => {
    return Object.values(cart).reduce((sum, item) => sum + item.price * item.qty, 0);
  }, [cart]);

  // Group items by category
  const groupedItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    
    // Filter items first by search
    let filtered = items;
    if (query) {
      filtered = items.filter((it) =>
        it.name.toLowerCase().includes(query) || (it.description && it.description.toLowerCase().includes(query))
      );
    }

    // Zomato Quick Filters
    if (filterVegOnly) {
      filtered = filtered.filter(it => it.is_veg && !it.is_egg);
    }

    if (filterBestseller) {
      filtered = filtered.filter(it => it.tags && it.tags.some(t => t.toLowerCase().includes('bestseller') || t.toLowerCase().includes('must try') || t.toLowerCase().includes('special') || t.toLowerCase().includes('signature')));
    }

    if (filterSpicy) {
      filtered = filtered.filter(it => it.spice_level && it.spice_level !== 'NONE');
    }

    if (filterUnder150) {
      filtered = filtered.filter(it => Number(it.base_price) <= 150);
    }

    // Map categories to items: Keep ALL categories in catMap so entire menu is always visible & scrollable
    const catMap = new Map<string, { category: string; slug: string; items: MenuItemDto[] }>();

    // Prepare active category buckets
    categories.forEach((cat) => {
      catMap.set(cat.id, { category: cat.name, slug: cat.slug, items: [] });
    });

    // Bucket items into their categories
    filtered.forEach((it) => {
      if (catMap.has(it.category_id)) {
        catMap.get(it.category_id)!.items.push(it);
      }
    });

    // Helper: Dietary sorting priority requested by user
    const getDietaryRank = (item: MenuItemDto): number => {
      if (item.is_veg && !item.is_egg) return 1;
      if (item.is_egg) return 2;
      const name = item.name.toLowerCase();
      const desc = (item.description || '').toLowerCase();
      if (name.includes('chicken') || desc.includes('chicken')) return 3;
      if (name.includes('fish') || name.includes('machhli') || desc.includes('fish') || desc.includes('machhli')) return 4;
      if (name.includes('mutton') || desc.includes('mutton')) return 5;
      if (name.includes('prawn') || name.includes('jhinga') || desc.includes('prawn') || desc.includes('jhinga')) return 6;
      return 7;
    };

    // Sort items within each category
    catMap.forEach((group) => {
      group.items.sort((a, b) => {
        if (filterSortPrice === 'ASC') {
          return Number(a.base_price) - Number(b.base_price);
        }
        if (filterSortPrice === 'DESC') {
          return Number(b.base_price) - Number(a.base_price);
        }
        const rankA = getDietaryRank(a);
        const rankB = getDietaryRank(b);
        if (rankA !== rankB) return rankA - rankB;
        return Number(a.base_price) - Number(b.base_price);
      });
    });

    return Array.from(catMap.values()).filter((group) => group.items.length > 0);
  }, [categories, items, searchQuery, filterVegOnly, filterBestseller, filterSpicy, filterUnder150, filterSortPrice]);

  // Category Scrollspy to auto-highlight category pill on scroll
  useEffect(() => {
    let timeoutId: any = null;
    const handleCategorySpy = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        if (window.scrollY <= 320) {
          setSelectedCategory('All');
          return;
        }
        if (groupedItems.length > 0) {
          const scrollPosition = window.scrollY + 200;
          for (let i = groupedItems.length - 1; i >= 0; i--) {
            const group = groupedItems[i];
            const secId = 'cat-sec-' + group.category.toLowerCase().replace(/[^a-z0-9]/g, '-');
            const el = document.getElementById(secId);
            if (el && el.offsetTop <= scrollPosition) {
              setSelectedCategory(group.category);
              break;
            }
          }
        }
      }, 50);
    };
    window.addEventListener('scroll', handleCategorySpy, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleCategorySpy);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [groupedItems]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalCartCount === 0) return;

    setOrderError(null);
    if (checkoutForm.orderType === 'DIRECT_DELIVERY' && !checkoutForm.address.trim()) {
      setOrderError('Please enter your delivery address in Rohini / Delhi NCR.');
      return;
    }

    setOrderSubmitting(true);
    try {
      const orderPayloadItems = Object.values(cart).map((it) => ({
        productId: it.itemId || it.id,
        variantId: it.variantId || undefined,
        name: it.name,
        unitPrice: it.price,
        quantity: it.qty
      }));

      const res = await submitOrder({
        customerName: checkoutForm.name.trim(),
        customerPhone: checkoutForm.phone.trim(),
        customerEmail: checkoutForm.email.trim() || undefined,
        orderType: checkoutForm.orderType,
        deliveryAddress: checkoutForm.address.trim() || undefined,
        specialInstructions: checkoutForm.instructions.trim()
          ? `${checkoutForm.instructions.trim()} (Customer: ${checkoutForm.name.trim()}, Phone: ${checkoutForm.phone.trim()})`
          : `Customer: ${checkoutForm.name.trim()}, Phone: ${checkoutForm.phone.trim()}`,
        paymentMode: checkoutForm.paymentMode,
        transactionRef: checkoutForm.paymentMode === 'UPI' && checkoutForm.transactionRef.trim() ? checkoutForm.transactionRef.trim() : undefined,
        items: orderPayloadItems
      });

      setOrderSuccess({ orderNumber: res.orderNumber, paymentMode: checkoutForm.paymentMode, whatsAppUrl: res.whatsAppUrl || null });
      setCart({});
      try {
        localStorage.removeItem('cw_cart');
      } catch {}
    } catch (err: any) {
      setOrderError(err.message || 'Order placement failed. Please try again or order on WhatsApp.');
    } finally {
      setOrderSubmitting(false);
    }
  };

  return (
    <div style={{ paddingBottom: 'var(--cw-space-20)', backgroundColor: '#FAF5EE', minHeight: '80vh' }}>
      {/* Search & Sticky Category Selector */}
      <section
        style={{
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid var(--cw-color-border)',
          padding: '16px 0 12px',
          position: 'sticky',
          top: 'var(--cw-header-height)',
          zIndex: 900,
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
        }}
      >
        <div className="cw-container">
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '240px' }}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="🔍 Search for chai, samosa, momos, thali..."
                style={{
                  width: '100%',
                  padding: '10px 16px',
                  borderRadius: '12px',
                  border: '1px solid #E5E7EB',
                  backgroundColor: '#F9FAFB',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>
            {totalCartCount > 0 && (
              <button
                onClick={() => {
                  setModalStep('CART');
                  setIsCheckoutOpen(true);
                }}
                style={{
                  backgroundColor: '#16A34A',
                  color: '#FFFFFF',
                  padding: '10px 18px',
                  borderRadius: '12px',
                  fontWeight: 800,
                  fontSize: '13px',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)'
                }}
              >
                🛒 Cart ({totalCartCount}) • ₹{totalCartPrice}
              </button>
            )}
          </div>

          {/* Zomato Sticky Quick-Filter Chips */}
          <div
            style={{
              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '8px',
              marginBottom: '10px',
              scrollbarWidth: 'none',
              WebkitOverflowScrolling: 'touch'
            }}
          >
            {/* 🟢 Veg Only */}
            <button
              type="button"
              onClick={() => setFilterVegOnly(!filterVegOnly)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 700,
                border: filterVegOnly ? '1.5px solid #16A34A' : '1px solid #E5E7EB',
                backgroundColor: filterVegOnly ? '#F0FDF4' : '#FFFFFF',
                color: filterVegOnly ? '#166534' : '#374151',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16A34A' }} />
              Veg Only
            </button>

            {/* ⭐ Bestsellers */}
            <button
              type="button"
              onClick={() => setFilterBestseller(!filterBestseller)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 700,
                border: filterBestseller ? '1.5px solid #F59E0B' : '1px solid #E5E7EB',
                backgroundColor: filterBestseller ? '#FFFBEB' : '#FFFFFF',
                color: filterBestseller ? '#B45309' : '#374151',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              <span>★</span> Bestseller
            </button>

            {/* 💰 Under ₹150 */}
            <button
              type="button"
              onClick={() => setFilterUnder150(!filterUnder150)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 700,
                border: filterUnder150 ? '1.5px solid #6F432A' : '1px solid #E5E7EB',
                backgroundColor: filterUnder150 ? '#FAF5EE' : '#FFFFFF',
                color: filterUnder150 ? '#6F432A' : '#374151',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              <span>⚡</span> Under ₹150
            </button>

            {/* 🌶️ Spicy */}
            <button
              type="button"
              onClick={() => setFilterSpicy(!filterSpicy)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 700,
                border: filterSpicy ? '1.5px solid #DC2626' : '1px solid #E5E7EB',
                backgroundColor: filterSpicy ? '#FEF2F2' : '#FFFFFF',
                color: filterSpicy ? '#991B1B' : '#374151',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              <span>🌶️</span> Spicy
            </button>

            {/* ↕️ Price Sort */}
            <button
              type="button"
              onClick={() => {
                if (filterSortPrice === 'NONE') setFilterSortPrice('ASC');
                else if (filterSortPrice === 'ASC') setFilterSortPrice('DESC');
                else setFilterSortPrice('NONE');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 700,
                border: filterSortPrice !== 'NONE' ? '1.5px solid #2563EB' : '1px solid #E5E7EB',
                backgroundColor: filterSortPrice !== 'NONE' ? '#EFF6FF' : '#FFFFFF',
                color: filterSortPrice !== 'NONE' ? '#1D4ED8' : '#374151',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              <span>↕</span> {filterSortPrice === 'ASC' ? 'Price: Low to High' : filterSortPrice === 'DESC' ? 'Price: High to Low' : 'Sort by Price'}
            </button>
          </div>

          {/* Active Filters Tag Strip */}
          {(filterVegOnly || filterBestseller || filterUnder150 || filterSpicy || filterSortPrice !== 'NONE' || Boolean(searchQuery.trim())) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
                padding: '8px 12px',
                backgroundColor: '#F8FAFC',
                borderRadius: '8px',
                border: '1px dashed #CBD5E1',
                marginBottom: '10px',
                fontSize: '12px'
              }}
            >
              <span style={{ fontWeight: 700, color: '#475569' }}>Applied Filters:</span>
              {filterVegOnly && (
                <span
                  onClick={() => setFilterVegOnly(false)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    backgroundColor: '#DCFCE7',
                    color: '#15803D',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                  title="Remove Veg Only filter"
                >
                  Veg Only ✕
                </span>
              )}
              {filterBestseller && (
                <span
                  onClick={() => setFilterBestseller(false)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    backgroundColor: '#FEF3C7',
                    color: '#B45309',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                  title="Remove Bestseller filter"
                >
                  ★ Bestseller ✕
                </span>
              )}
              {filterUnder150 && (
                <span
                  onClick={() => setFilterUnder150(false)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    backgroundColor: '#FAF5EE',
                    color: '#6F432A',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                  title="Remove Under ₹150 filter"
                >
                  Under ₹150 ✕
                </span>
              )}
              {filterSpicy && (
                <span
                  onClick={() => setFilterSpicy(false)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    backgroundColor: '#FEE2E2',
                    color: '#B91C1C',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                  title="Remove Spicy filter"
                >
                  🌶️ Spicy ✕
                </span>
              )}
              {filterSortPrice !== 'NONE' && (
                <span
                  onClick={() => setFilterSortPrice('NONE')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    backgroundColor: '#EFF6FF',
                    color: '#1D4ED8',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                  title="Remove Price sorting"
                >
                  {filterSortPrice === 'ASC' ? 'Price: Low to High' : 'Price: High to Low'} ✕
                </span>
              )}
              {searchQuery.trim() && (
                <span
                  onClick={() => setSearchQuery('')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    backgroundColor: '#E2E8F0',
                    color: '#334155',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                  title="Clear search"
                >
                  Search: "{searchQuery.trim()}" ✕
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setFilterVegOnly(false);
                  setFilterBestseller(false);
                  setFilterUnder150(false);
                  setFilterSpicy(false);
                  setFilterSortPrice('NONE');
                  setSearchQuery('');
                }}
                style={{
                  marginLeft: 'auto',
                  border: 'none',
                  background: 'none',
                  color: '#DC2626',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '12px',
                  textDecoration: 'underline'
                }}
              >
                Clear All
              </button>
            </div>
          )}

          {/* Enhanced Category Bar with Left/Right Scroll Arrows */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => scrollCategories('left')}
                aria-label="Scroll categories left"
                style={{
                  position: 'absolute',
                  left: -8,
                  zIndex: 10,
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--cw-color-border)',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  color: 'var(--cw-color-primary)',
                  fontWeight: 800,
                  lineHeight: 1
                }}
              >
                ‹
              </button>
            )}

            <div
              ref={categoryScrollRef}
              onScroll={checkCategoryScroll}
              style={{
                display: 'flex',
                gap: '8px',
                overflowX: 'auto',
                padding: '4px 6px',
                scrollbarWidth: 'none',
                WebkitOverflowScrolling: 'touch',
                scrollBehavior: 'smooth',
                width: '100%'
              }}
            >
              <button
                onClick={(e) => handleSelectCategory('All', e)}
                style={{
                  whiteSpace: 'nowrap',
                  padding: '8px 18px',
                  borderRadius: 'var(--cw-radius-pill)',
                  border: '1px solid',
                  borderColor: selectedCategory === 'All' ? 'var(--cw-color-primary)' : 'var(--cw-color-border)',
                  backgroundColor: selectedCategory === 'All' ? 'var(--cw-color-primary)' : '#FFFFFF',
                  color: selectedCategory === 'All' ? '#FFFFFF' : 'var(--cw-color-text-main)',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'all 0.18s ease',
                  flexShrink: 0
                }}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={(e) => handleSelectCategory(cat.name, e)}
                  style={{
                    whiteSpace: 'nowrap',
                    padding: '8px 18px',
                    borderRadius: 'var(--cw-radius-pill)',
                    border: '1px solid',
                    borderColor: selectedCategory === cat.name ? 'var(--cw-color-primary)' : 'var(--cw-color-border)',
                    backgroundColor: selectedCategory === cat.name ? 'var(--cw-color-primary)' : '#FFFFFF',
                    color: selectedCategory === cat.name ? '#FFFFFF' : 'var(--cw-color-text-main)',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    transition: 'all 0.18s ease',
                    flexShrink: 0
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {canScrollRight && (
              <button
                type="button"
                onClick={() => scrollCategories('right')}
                aria-label="Scroll categories right"
                style={{
                  position: 'absolute',
                  right: -8,
                  zIndex: 10,
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--cw-color-border)',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  color: 'var(--cw-color-primary)',
                  fontWeight: 800,
                  lineHeight: 1
                }}
              >
                ›
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="cw-container" style={{ marginTop: 'var(--cw-space-8)' }}>
        {/* Loading State */}
        {loading && (
          <div style={{ padding: '60px 20px', display: 'flex', justifyContent: 'center' }}>
            <ChaiLoader
              label="Brewing Chaiwale Menu..."
              sublabel="Connecting to central database for authentic fresh specials"
            />
          </div>
        )}

        {/* Error State with Retry */}
        {error && !loading && (
          <div
            style={{
              backgroundColor: '#FEF2F2',
              border: '1px solid #F87171',
              borderRadius: 'var(--cw-radius-lg)',
              padding: '24px',
              textAlign: 'center',
              margin: '30px auto',
              maxWidth: '520px'
            }}
          >
            <span style={{ fontSize: '32px' }}>⚠️</span>
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#991B1B', marginTop: '8px' }}>
              Unable to Load Menu
            </h3>
            <p style={{ fontSize: '13px', color: '#7F1D1D', marginTop: '4px', marginBottom: '16px' }}>
              {error}
            </p>
            <button
              onClick={loadData}
              style={{
                backgroundColor: '#DC2626',
                color: '#FFFFFF',
                padding: '8px 20px',
                borderRadius: 'var(--cw-radius-md)',
                fontWeight: 600,
                fontSize: '13px',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && groupedItems.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--cw-color-text-muted)' }}>
            <span style={{ fontSize: '40px' }}>🔍</span>
            <p style={{ fontSize: '18px', fontWeight: 700, marginTop: '8px', color: 'var(--cw-color-dark)' }}>
              No matching items found
            </p>
            <p style={{ fontSize: '14px', marginTop: '4px' }}>
              Try searching with a different term or select another category.
            </p>
          </div>
        )}

        {/* Dynamic Category Sections */}
        {!loading &&
          !error &&
          groupedItems.map(({ category, items: categoryItems }) => (
            <section
              key={category}
              id={'cat-sec-' + (category.toLowerCase().replace(/[^a-z0-9]/g, '-'))}
              style={{ marginBottom: '32px', scrollMarginTop: '160px' }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '10px',
                  marginBottom: '16px',
                  borderBottom: '2px solid #E5E7EB',
                  paddingBottom: '6px'
                }}
              >
                <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#111827' }}>
                  {category}
                </h2>
                <span style={{ fontSize: '13px', color: '#6B7280', fontWeight: 600 }}>
                  ({categoryItems.length} items)
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                  gap: '14px'
                }}
              >
                {categoryItems.map((item) => {
                  const dishCartQty = Object.values(cart)
                    .filter((c) => c.itemId === item.id || c.id === item.id)
                    .reduce((sum, c) => sum + c.qty, 0);

                  return (
                    <FoodCard
                      key={item.id}
                      id={item.id}
                      name={item.name}
                      price={Number(item.base_price)}
                      category={category}
                      isVeg={item.is_veg}
                      isEgg={item.is_egg}
                      spiceLevel={item.spice_level}
                      tags={item.tags}
                      variants={item.variants}
                      description={item.description || undefined}
                      imageSrc={item.image_path || undefined}
                      currentQty={dishCartQty}
                      onAddToCart={handleAddToCart}
                    />
                  );
                })}
              </div>
            </section>
          ))}
      </div>

      {/* Floating Category Menu Button for Mobile & Desktop (Bottom-left to avoid WhatsApp/Delivery floats) */}
      {showScrollNavButton && !isCheckoutOpen && !isCategorySheetOpen && (
        <button
          type="button"
          onClick={() => setIsCategorySheetOpen(true)}
          style={{
            position: 'fixed',
            bottom: totalCartCount > 0 ? '84px' : '24px',
            left: '18px',
            zIndex: 998,
            backgroundColor: '#0F172A',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '24px',
            padding: '10px 18px',
            fontSize: '13px',
            fontWeight: 800,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 18px rgba(0,0,0,0.3)',
            transition: 'all 0.2s ease'
          }}
        >
          <span>📖</span>
          <span>Browse Menu</span>
        </button>
      )}

      {/* Category Bottom Sheet Modal */}
      {isCategorySheetOpen && (
        <div
          onClick={() => setIsCategorySheetOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(3px)',
            zIndex: 1050,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: '24px',
              borderTopRightRadius: '24px',
              width: '100%',
              maxWidth: '460px',
              maxHeight: '75vh',
              overflowY: 'auto',
              padding: '20px 20px 32px 20px',
              boxShadow: '0 -8px 30px rgba(0,0,0,0.2)',
              position: 'relative'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ fontSize: '17px', fontWeight: 800, color: '#1E2328' }}>
                📖 Menu Categories
              </div>
              <button
                type="button"
                onClick={() => setIsCategorySheetOpen(false)}
                style={{
                  background: '#F1F5F9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  fontSize: '15px',
                  color: '#64748B'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {categories.map((cat) => {
                const count = items.filter(i => i.category_id === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setIsCategorySheetOpen(false);
                      setTimeout(() => {
                        const secId = 'cat-sec-' + (cat.name.toLowerCase().replace(/[^a-z0-9]/g, '-'));
                        const el = document.getElementById(secId);
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }, 100);
                    }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      border: '1px solid #E5E7EB',
                      backgroundColor: '#FFFFFF',
                      fontSize: '14px',
                      fontWeight: 700,
                      color: '#1F2937',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <span>{cat.name}</span>
                    <span style={{ fontSize: '12px', color: '#6B7280', backgroundColor: '#F3F4F6', padding: '2px 8px', borderRadius: '12px' }}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Zomato-Style Sticky Bottom Cart Bar */}
      {totalCartCount > 0 && !isCheckoutOpen && (
        <div
          style={{
            position: 'fixed',
            bottom: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 32px)',
            maxWidth: '520px',
            backgroundColor: '#16A34A',
            color: '#FFFFFF',
            borderRadius: '14px',
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 8px 24px rgba(22, 163, 74, 0.4)',
            zIndex: 1000
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '13.5px', fontWeight: 800, letterSpacing: '0.02em' }}>
              🛒 {totalCartCount} ITEM{totalCartCount > 1 ? 'S' : ''} • ₹{totalCartPrice}
            </span>
            <span style={{ fontSize: '11px', opacity: 0.9, fontWeight: 500 }}>
              Direct Kitchen Delivery • Tap to Review
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setModalStep('CART');
              setIsCheckoutOpen(true);
            }}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#16A34A',
              padding: '9px 18px',
              borderRadius: '10px',
              fontWeight: 800,
              fontSize: '13px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
            }}
          >
            View Cart →
          </button>
        </div>
      )}

      {/* Cart & Checkout Drawer / Modal */}
      {isCheckoutOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            padding: '16px'
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--cw-radius-xl)',
              maxWidth: '490px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              WebkitOverflowScrolling: 'touch',
              padding: '24px 20px',
              boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
              position: 'relative'
            }}
          >
            <button
              onClick={() => {
                setIsCheckoutOpen(false);
                setOrderSuccess(null);
              }}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: '#F1F5F9',
                border: 'none',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                fontSize: '16px',
                cursor: 'pointer',
                color: '#64748B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10
              }}
            >
              ✕
            </button>

            {orderSuccess ? (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: '#FEF3C7',
                  color: '#D97706',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '32px',
                  margin: '0 auto 10px auto'
                }}>
                  ⏳
                </div>
                <h3 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--cw-color-primary)', margin: 0 }}>
                  Order Placed Successfully!
                </h3>
                <div style={{
                  display: 'inline-block',
                  backgroundColor: '#FEF3C7',
                  color: '#92400E',
                  fontWeight: 700,
                  fontSize: '12px',
                  padding: '4px 14px',
                  borderRadius: '12px',
                  marginTop: '8px'
                }}>
                  🟡 Awaiting Store Confirmation
                </div>
                <p style={{ fontSize: '15px', color: '#1E293B', marginTop: '10px' }}>
                  Order Number: <strong>#{orderSuccess.orderNumber}</strong>
                </p>

                {/* Prominent Call Restaurant Confirmation Alert */}
                <div style={{
                  backgroundColor: '#FFFBEB',
                  border: '2px solid #F59E0B',
                  borderRadius: 'var(--cw-radius-lg)',
                  padding: '16px',
                  margin: '16px 0',
                  textAlign: 'center',
                  boxShadow: '0 4px 14px rgba(245, 158, 11, 0.18)'
                }}>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#B45309', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>
                    ⚠️ Please Call Restaurant to Confirm Order
                  </div>
                  <p style={{ fontSize: '13px', color: '#78350F', margin: '0 0 12px 0', fontWeight: 500 }}>
                    Our kitchen will begin preparing your food fresh as soon as your confirmation is received.
                  </p>
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <a
                      href="tel:+919310112564"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#6F432A',
                        color: '#FFFFFF',
                        padding: '10px 16px',
                        borderRadius: 'var(--cw-radius-md)',
                        fontWeight: 700,
                        fontSize: '13px',
                        textDecoration: 'none'
                      }}
                    >
                      📞 Call +91 93101 12564
                    </a>
                    <a
                      href="tel:+919310110414"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#FFFFFF',
                        color: '#6F432A',
                        border: '1.5px solid #6F432A',
                        padding: '10px 16px',
                        borderRadius: 'var(--cw-radius-md)',
                        fontWeight: 700,
                        fontSize: '13px',
                        textDecoration: 'none'
                      }}
                    >
                      📞 Call +91 93101 10414
                    </a>
                  </div>
                </div>
                {orderSuccess.paymentMode === 'UPI' && (
                  <div style={{ padding: '12px', backgroundColor: '#FEF3C7', border: '1px solid #FCD34D', borderRadius: 'var(--cw-radius-md)', margin: '14px 0', fontSize: '13px', color: '#92400E' }}>
                    📱 <strong>UPI Payment Status: PENDING VERIFICATION</strong><br />
                    Your transaction reference has been logged. Our store & billing team will verify the payment and confirm your order.
                  </div>
                )}
                {orderSuccess.paymentMode === 'CASH' && (
                  <div style={{ padding: '12px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 'var(--cw-radius-md)', margin: '14px 0', fontSize: '13px', color: '#166534' }}>
                    💵 <strong>Payment Mode: CASH ON DELIVERY / PICKUP</strong><br />
                    Please keep exact cash ready upon order arrival or store pickup.
                  </div>
                )}
                <p style={{ fontSize: '13px', color: 'var(--cw-color-text-muted)', marginTop: '4px', lineHeight: 1.5 }}>
                  Your order has been transmitted directly to our Rohini store. The store team is reviewing your order and will confirm it shortly.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '20px' }}>
                  {/* WhatsApp Confirm Button */}
                  {orderSuccess.whatsAppUrl && (
                    <a
                      href={orderSuccess.whatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px',
                        backgroundColor: '#25D366',
                        color: '#FFFFFF',
                        padding: '14px',
                        borderRadius: 'var(--cw-radius-md)',
                        fontWeight: 800,
                        fontSize: '15px',
                        textDecoration: 'none',
                        boxShadow: '0 4px 12px rgba(37, 211, 102, 0.3)'
                      }}
                    >
                      📲 Send Details to Store on WhatsApp
                    </a>
                  )}
                  <div style={{ display: 'flex', gap: '10px' }}>
                  <Link
                    href={`/track?order=${orderSuccess.orderNumber}`}
                    style={{
                      flex: 1,
                      backgroundColor: 'var(--cw-color-primary)',
                      color: '#FFFFFF',
                      textAlign: 'center',
                      padding: '12px',
                      borderRadius: 'var(--cw-radius-md)',
                      fontWeight: 700,
                      fontSize: '14px',
                      textDecoration: 'none'
                    }}
                  >
                    Track Order Live →
                  </Link>
                  <button
                    onClick={() => {
                      setIsCheckoutOpen(false);
                      setOrderSuccess(null);
                    }}
                    style={{
                      padding: '12px 18px',
                      backgroundColor: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      borderRadius: 'var(--cw-radius-md)',
                      fontWeight: 600,
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
              </div>
            ) : modalStep === 'CART' ? (
              /* ================= STEP 1: CART VIEW ================= */
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '14px', borderBottom: '1px solid #E2E8F0', marginBottom: '16px', paddingRight: '36px' }}>
                  <div>
                    <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--cw-color-dark)', margin: 0 }}>
                      🛒 Your Order Cart
                    </h3>
                    <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>
                      {totalCartCount} item{totalCartCount > 1 ? 's' : ''} in cart
                    </span>
                  </div>
                  {totalCartCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearCart}
                      style={{
                        background: '#FEF2F2',
                        border: '1px solid #FECACA',
                        color: '#DC2626',
                        borderRadius: 'var(--cw-radius-pill)',
                        padding: '5px 12px',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      🗑️ Clear Cart
                    </button>
                  )}
                </div>

                {totalCartCount === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px 12px' }}>
                    <span style={{ fontSize: '48px', display: 'block', marginBottom: '8px' }}>☕</span>
                    <h4 style={{ fontSize: '18px', fontWeight: 700, color: '#0F172A', marginBottom: '6px' }}>
                      Your Cart is Empty
                    </h4>
                    <p style={{ fontSize: '13px', color: '#64748B', marginBottom: '20px' }}>
                      Add piping hot kulhad chai, butter toast, samosas, or lunch combos from our Rohini kitchen!
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsCheckoutOpen(false)}
                      style={{
                        backgroundColor: 'var(--cw-color-primary)',
                        color: '#FFFFFF',
                        padding: '10px 24px',
                        borderRadius: 'var(--cw-radius-pill)',
                        fontWeight: 700,
                        fontSize: '13px',
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      Browse Menu Items →
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Cart Items List */}
                    <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px', paddingRight: '4px' }}>
                      {Object.values(cart).map((it) => (
                        <div
                          key={it.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 12px',
                            backgroundColor: '#FAF5EE',
                            borderRadius: 'var(--cw-radius-md)',
                            border: '1px solid #EAE0D2'
                          }}
                        >
                          <div style={{ flex: 1, minWidth: 0, marginRight: '10px' }}>
                            <div style={{ fontWeight: 700, fontSize: '14px', color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {it.name}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748B' }}>
                              ₹{it.price} each
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            {/* Quantity Controls */}
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                backgroundColor: 'var(--cw-color-primary)',
                                borderRadius: 'var(--cw-radius-pill)',
                                padding: '3px 8px',
                                color: '#FFFFFF',
                                boxShadow: '0 1px 4px rgba(111, 67, 42, 0.2)'
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(it.id, -1)}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#FFFFFF',
                                  fontSize: '16px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  padding: '0 4px',
                                  lineHeight: 1
                                }}
                              >
                                -
                              </button>
                              <span style={{ fontSize: '13px', fontWeight: 700, minWidth: '18px', textAlign: 'center' }}>
                                {it.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(it.id, 1)}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#FFFFFF',
                                  fontSize: '16px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  padding: '0 4px',
                                  lineHeight: 1
                                }}
                              >
                                +
                              </button>
                            </div>

                            {/* Line Total */}
                            <div style={{ fontWeight: 700, fontSize: '14px', color: '#0F172A', minWidth: '50px', textAlign: 'right' }}>
                              ₹{it.price * it.qty}
                            </div>

                            {/* Remove button */}
                            <button
                              type="button"
                              onClick={() => handleRemoveCartItem(it.id)}
                              title="Remove item"
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#94A3B8',
                                fontSize: '16px',
                                cursor: 'pointer',
                                padding: '2px 4px',
                                display: 'flex',
                                alignItems: 'center'
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Bill Breakdown */}
                    <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 'var(--cw-radius-md)', padding: '12px 14px', marginBottom: '18px', fontSize: '13px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#475569' }}>
                        <span>Items Subtotal</span>
                        <span style={{ fontWeight: 600 }}>₹{totalCartPrice}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#16A34A', fontSize: '12px' }}>
                        <span>Restaurant GST (Zero-Tax)</span>
                        <span>₹0 (Included)</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#16A34A', fontSize: '12px' }}>
                        <span>Delivery (Rohini Hub)</span>
                        <span>FREE</span>
                      </div>
                      <div style={{ borderTop: '1px solid #CBD5E1', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '16px', color: '#0F172A' }}>
                        <span>To Pay</span>
                        <span style={{ color: 'var(--cw-color-primary)' }}>₹{totalCartPrice}</span>
                      </div>
                    </div>

                    {/* Bottom Cart Actions */}
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setIsCheckoutOpen(false)}
                        style={{
                          flex: 1,
                          padding: '12px',
                          backgroundColor: '#FFFFFF',
                          border: '1.5px solid var(--cw-color-border)',
                          borderRadius: 'var(--cw-radius-md)',
                          fontWeight: 700,
                          fontSize: '13px',
                          color: '#475569',
                          cursor: 'pointer'
                        }}
                      >
                        + Add More Items
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalStep('CHECKOUT')}
                        style={{
                          flex: 1.6,
                          padding: '12px',
                          backgroundColor: 'var(--cw-color-primary)',
                          border: 'none',
                          borderRadius: 'var(--cw-radius-md)',
                          fontWeight: 800,
                          fontSize: '14px',
                          color: '#FFFFFF',
                          cursor: 'pointer',
                          boxShadow: '0 4px 12px rgba(111, 67, 42, 0.25)'
                        }}
                      >
                        Checkout (₹{totalCartPrice}) →
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              /* ================= STEP 2: CHECKOUT FORM ================= */
              <form onSubmit={handlePlaceOrder}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                  <button
                    type="button"
                    onClick={() => setModalStep('CART')}
                    style={{
                      background: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      borderRadius: 'var(--cw-radius-pill)',
                      padding: '5px 12px',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#334155',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    ← Back to Cart
                  </button>
                  <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>
                    {totalCartCount} items • Total: ₹{totalCartPrice}
                  </span>
                </div>

                <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--cw-color-dark)', marginBottom: '4px' }}>
                  Delivery & Payment Details
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--cw-color-text-muted)', marginBottom: '16px' }}>
                  Freshly prepared at Chaiwale Rohini. Transparent zero-tax pricing.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Your Name *</label>
                    <input
                      type="text"
                      required
                      value={checkoutForm.name}
                      onChange={(e) => setCheckoutForm({ ...checkoutForm, name: e.target.value })}
                      placeholder="e.g. Rahul Sharma"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 'var(--cw-radius-md)', border: '1px solid #CBD5E1', fontSize: '13px' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={checkoutForm.phone}
                      onChange={(e) => setCheckoutForm({ ...checkoutForm, phone: e.target.value })}
                      placeholder="+91 99999 99999"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 'var(--cw-radius-md)', border: '1px solid #CBD5E1', fontSize: '13px' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px', color: '#1E293B' }}>
                      Email Address <span style={{ fontWeight: 400, color: '#64748B' }}>(Optional — for order receipt & status)</span>
                    </label>
                    <input
                      type="email"
                      value={checkoutForm.email}
                      onChange={(e) => setCheckoutForm({ ...checkoutForm, email: e.target.value })}
                      placeholder="e.g. rahul@gmail.com"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 'var(--cw-radius-md)', border: '1px solid #CBD5E1', fontSize: '13px' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: '#0F172A' }}>
                      Order Type *
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                      {[
                        { value: 'DIRECT_DELIVERY' as const, label: '🛵 Delivery', sub: 'Doorstep' },
                        { value: 'TAKEAWAY' as const, label: '🥡 Takeaway', sub: 'Self Pickup' },
                        { value: 'DINE_IN' as const, label: '🍽️ Dine-In', sub: 'At Store' }
                      ].map((opt) => {
                        const active = checkoutForm.orderType === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setCheckoutForm({ ...checkoutForm, orderType: opt.value })}
                            style={{
                              padding: '9px 6px',
                              borderRadius: 'var(--cw-radius-md)',
                              border: active ? '2px solid var(--cw-color-primary)' : '1px solid #CBD5E1',
                              backgroundColor: active ? '#FAF5EE' : '#FFFFFF',
                              cursor: 'pointer',
                              textAlign: 'center'
                            }}
                          >
                            <div style={{ fontSize: '12px', fontWeight: 800, color: '#0F172A' }}>{opt.label}</div>
                            <div style={{ fontSize: '10px', color: '#64748B', marginTop: '1px' }}>{opt.sub}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                      {checkoutForm.orderType === 'DIRECT_DELIVERY'
                        ? 'Delivery Address (Rohini / Delhi NCR) *'
                        : checkoutForm.orderType === 'TAKEAWAY'
                          ? 'Pickup Note / Area (Optional)'
                          : 'Table Number / Seating Note (Optional)'}
                    </label>
                    <input
                      type="text"
                      required={checkoutForm.orderType === 'DIRECT_DELIVERY'}
                      value={checkoutForm.address}
                      onChange={(e) => setCheckoutForm({ ...checkoutForm, address: e.target.value })}
                      placeholder={
                        checkoutForm.orderType === 'DIRECT_DELIVERY'
                          ? 'House/Plot no., Sector 3 / DC Chowk'
                          : checkoutForm.orderType === 'TAKEAWAY'
                            ? 'e.g. Will pick up in 15 mins'
                            : 'e.g. Table 2 or Ground Floor'
                      }
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 'var(--cw-radius-md)', border: '1px solid #CBD5E1', fontSize: '13px' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Special Instructions</label>
                    <input
                      type="text"
                      value={checkoutForm.instructions}
                      onChange={(e) => setCheckoutForm({ ...checkoutForm, instructions: e.target.value })}
                      placeholder="e.g. Less sugar in chai, extra spicy samosa chutney"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 'var(--cw-radius-md)', border: '1px solid #CBD5E1', fontSize: '13px' }}
                    />
                  </div>

                  {/* Payment Mode Selection: CASH / COD or UPI SCAN only */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: '#0F172A' }}>
                      Select Payment Mode *
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                      <label
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          padding: '12px 8px',
                          borderRadius: 'var(--cw-radius-md)',
                          border: checkoutForm.paymentMode === 'CASH' ? '2px solid var(--cw-color-primary)' : '1px solid #CBD5E1',
                          backgroundColor: checkoutForm.paymentMode === 'CASH' ? '#FFFBEB' : '#FFFFFF',
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <input
                          type="radio"
                          name="paymentMode"
                          value="CASH"
                          checked={checkoutForm.paymentMode === 'CASH'}
                          onChange={() => setCheckoutForm({ ...checkoutForm, paymentMode: 'CASH' })}
                          style={{ display: 'none' }}
                        />
                        <span style={{ fontSize: '22px', marginBottom: '4px' }}>💵</span>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>CASH / COD</span>
                        <span style={{ fontSize: '11px', color: '#64748B' }}>Pay on Delivery</span>
                      </label>

                      <label
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          padding: '12px 8px',
                          borderRadius: 'var(--cw-radius-md)',
                          border: checkoutForm.paymentMode === 'UPI' ? '2px solid var(--cw-color-primary)' : '1px solid #CBD5E1',
                          backgroundColor: checkoutForm.paymentMode === 'UPI' ? '#FFFBEB' : '#FFFFFF',
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <input
                          type="radio"
                          name="paymentMode"
                          value="UPI"
                          checked={checkoutForm.paymentMode === 'UPI'}
                          onChange={() => setCheckoutForm({ ...checkoutForm, paymentMode: 'UPI' })}
                          style={{ display: 'none' }}
                        />
                        <span style={{ fontSize: '22px', marginBottom: '4px' }}>📱</span>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>UPI SCAN</span>
                        <span style={{ fontSize: '11px', color: '#64748B' }}>Paytm / GPay QR</span>
                      </label>
                    </div>
                  </div>

                  {/* UPI QR & Reference Capture Box */}
                  {checkoutForm.paymentMode === 'UPI' && (
                    <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 'var(--cw-radius-md)', padding: '14px', textAlign: 'center' }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                        Scan Genuine Chaiwale Paytm QR
                      </div>
                      <p style={{ fontSize: '11px', color: '#64748B', marginBottom: '10px' }}>
                        Account: {upiConfig?.accountName || 'Shubham Sharma'} • UPI ID: {upiConfig?.upiId || 'chaiwale@ptyes'}
                      </p>
                      <div style={{ display: 'inline-block', backgroundColor: '#FFFFFF', padding: '10px', borderRadius: '12px', border: '1.5px solid #CBD5E1', marginBottom: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                        <img
                          src={upiConfig?.qrUrl || ASSETS.qrCode}
                          alt="Chaiwale Paytm UPI QR"
                          style={{ width: '180px', height: '180px', objectFit: 'contain', display: 'block', borderRadius: '6px' }}
                        />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '10px' }}>
                        <code style={{ fontSize: '12px', backgroundColor: '#E2E8F0', padding: '4px 8px', borderRadius: '4px', fontWeight: 600 }}>
                          {upiConfig?.upiId || 'chaiwale@ptyes'}
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(upiConfig?.upiId || 'chaiwale@ptyes');
                            setCopiedUpi(true);
                            setTimeout(() => setCopiedUpi(false), 2000);
                          }}
                          style={{
                            fontSize: '11px',
                            padding: '4px 10px',
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #CBD5E1',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontWeight: 600
                          }}
                        >
                          {copiedUpi ? '✓ Copied' : '📋 Copy UPI ID'}
                        </button>
                      </div>

                      <div style={{ marginTop: '10px', textAlign: 'left' }}>
                        <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                          UPI Transaction Ref / UTR (Optional — helps faster confirmation)
                        </label>
                        <input
                          type="text"
                          value={checkoutForm.transactionRef}
                          onChange={(e) => setCheckoutForm({ ...checkoutForm, transactionRef: e.target.value })}
                          placeholder="e.g. 12-digit UTR / Paytm Ref No."
                          style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontSize: '12.5px' }}
                        />
                      </div>

                      <div style={{ marginTop: '10px', padding: '10px 14px', backgroundColor: '#FEF3C7', borderRadius: '8px', border: '1px solid #FCD34D', textAlign: 'left' }}>
                        <p style={{ fontSize: '12px', color: '#92400E', margin: 0, lineHeight: 1.5, fontWeight: 600 }}>
                          📱 <strong>Instant Payment:</strong> Scan the QR code using Paytm, Google Pay, PhonePe or BHIM UPI and place your order. Our kitchen team will confirm receipt upon order dispatch.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {orderError && (
                  <div style={{ marginTop: '14px', padding: '10px 12px', backgroundColor: '#FEE2E2', border: '1px solid #FCA5A5', color: '#991B1B', borderRadius: 'var(--cw-radius-md)', fontSize: '12.5px', fontWeight: 600 }}>
                    ⚠️ {orderError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={orderSubmitting}
                  style={{
                    width: '100%',
                    marginTop: '20px',
                    padding: '14px',
                    backgroundColor: orderSubmitting ? '#94A3B8' : 'var(--cw-color-primary)',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '15px',
                    borderRadius: 'var(--cw-radius-md)',
                    border: 'none',
                    cursor: orderSubmitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 12px rgba(111, 67, 42, 0.25)'
                  }}
                >
                  {orderSubmitting ? 'Transmitting to Kitchen...' : `Confirm & Place Order (₹${totalCartPrice}) →`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
