import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  MapPin,
  Star,
  ShieldCheck,
  MessageCircle,
  Handshake,
  Tractor,
  Sparkles,
  CheckCircle2,
  X,
  Send,
  Clock,
  SlidersHorizontal,
  ArrowRight,
  Package,
  Wheat,
} from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, formatFriendlyDbError } from '../../firebase';
import { formatINR } from '../../data/agriData';
import {
  CATEGORY_OPTIONS,
  DealType,
  EXCHANGE_IMAGES,
  EquipmentCategory,
  ExchangeKind,
  ExchangeListingItem,
  ExchangeMessage,
} from '../../data/exchangeData';

interface FarmerExchangeViewProps {
  userName: string;
  listings: ExchangeListingItem[];
  persistedListingIds: string[];
  threads: Record<string, ExchangeMessage[]>;
  onCreateListing: (item: ExchangeListingItem, persisted?: boolean) => void;
  onSendMessage: (listingId: string, msg: ExchangeMessage) => void;
  onToggleBooked: (listingId: string) => void;
}

const DEFAULT_CATEGORY_IMG: Record<EquipmentCategory, string | undefined> = {
  Tractor: EXCHANGE_IMAGES.tractor,
  Harvester: EXCHANGE_IMAGES.harvester,
  'Sprayer & Drone': EXCHANGE_IMAGES.drone,
  Implements: EXCHANGE_IMAGES.rotavator,
  Irrigation: EXCHANGE_IMAGES.solarPump,
  'Crates & Storage': undefined,
};

export const FarmerExchangeView: React.FC<FarmerExchangeViewProps> = ({
  userName,
  listings,
  persistedListingIds,
  threads,
  onCreateListing,
  onSendMessage,
  onToggleBooked,
}) => {
  const [kindTab, setKindTab] = useState<'all' | ExchangeKind>('all');
  const [category, setCategory] = useState<'All' | EquipmentCategory>('All');
  const [dealFilter, setDealFilter] = useState<'all' | DealType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'nearest' | 'price_low' | 'recent'>('nearest');

  // Detail & live negotiation drawer
  const [activeListingId, setActiveListingId] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');

  // Create listing / post need modal
  const [showPostModal, setShowPostModal] = useState(false);
  const [postKind, setPostKind] = useState<ExchangeKind>('offer');
  const [postDeal, setPostDeal] = useState<DealType>('rent');
  const [postCategory, setPostCategory] = useState<EquipmentCategory>('Tractor');
  const [postTitle, setPostTitle] = useState('');
  const [postDesc, setPostDesc] = useState('');
  const [postPrice, setPostPrice] = useState('600');
  const [postUnit, setPostUnit] = useState('hr');
  const [postVillage, setPostVillage] = useState('Chevella');
  const [postWithDriver, setPostWithDriver] = useState(true);
  const [toastMsg, setToastMsg] = useState('');

  const activeListing = useMemo(
    () => listings.find((l) => l.id === activeListingId) || null,
    [listings, activeListingId]
  );

  // Automatic smart mutual match detection (e.g. Tractor Offer <-> Tractor Need!)
  const smartMatches = useMemo(() => {
    const offers = listings.filter((l) => l.listingKind === 'offer' && l.status === 'active');
    const needs = listings.filter((l) => l.listingKind === 'need' && l.status === 'active');
    const pairs: Array<{ offer: ExchangeListingItem; need: ExchangeListingItem }> = [];
    for (const need of needs) {
      const match = offers.find((o) => o.category === need.category);
      if (match) pairs.push({ offer: match, need });
    }
    return pairs.slice(0, 2);
  }, [listings]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = listings.filter((item) => {
      if (kindTab !== 'all' && item.listingKind !== kindTab) return false;
      if (category !== 'All' && item.category !== category) return false;
      if (dealFilter !== 'all' && item.dealType !== dealFilter) return false;
      if (
        q &&
        !(
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.village.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.ownerName.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'nearest') return [...list].sort((a, b) => a.distanceKm - b.distanceKm);
    if (sortBy === 'price_low') return [...list].sort((a, b) => a.priceAmount - b.priceAmount);
    return list;
  }, [listings, kindTab, category, dealFilter, searchQuery, sortBy]);

  const offerCount = listings.filter((l) => l.listingKind === 'offer').length;
  const needCount = listings.filter((l) => l.listingKind === 'need').length;
  const bookedCount = listings.filter((l) => l.status === 'booked').length;

  const showToast = (text: string) => {
    setToastMsg(text);
    window.setTimeout(() => setToastMsg(''), 3500);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postDesc.trim()) return;

    const uid = auth.currentUser?.uid || 'local-farmer';
    const newId = `ex_${Date.now()}`;
    const priceNum = Math.max(0, Number(postPrice) || 0);

    const newItem: ExchangeListingItem = {
      id: newId,
      ownerId: uid,
      ownerName: userName || 'Vasavi Patlori',
      ownerRating: 5.0,
      completedDeals: 1,
      verified: Boolean(auth.currentUser?.emailVerified),
      listingKind: postKind,
      dealType: postDeal,
      category: postCategory,
      title: postTitle.trim(),
      description: postDesc.trim(),
      priceAmount: priceNum,
      priceUnit: postUnit.trim() || 'hr',
      village: postVillage.trim() || 'Hyderabad Belt',
      distanceKm: 2.4,
      availableText: postKind === 'offer' ? 'Available immediately' : 'Needed this week',
      specs: [postCategory, postWithDriver ? 'With Operator' : 'Equipment Only', postDeal.toUpperCase()],
      imageUrl: postKind === 'offer' ? DEFAULT_CATEGORY_IMG[postCategory] : undefined,
      status: 'active',
      postedAgo: 'Just now',
      withOperator: postWithDriver,
      condition: postKind === 'offer' ? 'Ready to Use' : undefined,
    };

    let persisted = false;
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'exchangeListings', newId), {
          id: newId,
          ownerId: uid,
          ownerName: newItem.ownerName.slice(0, 80),
          listingKind: newItem.listingKind,
          dealType: newItem.dealType,
          category: newItem.category,
          title: newItem.title.slice(0, 100),
          description: newItem.description.slice(0, 500),
          priceAmount: newItem.priceAmount,
          priceUnit: newItem.priceUnit.slice(0, 24),
          village: newItem.village.slice(0, 100),
          visibility: 'community',
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        persisted = true;
      } catch (err) {
        showToast(`Shown locally — ${formatFriendlyDbError(err)}`);
      }
    }

    onCreateListing(newItem, persisted);
    setShowPostModal(false);
    setPostTitle('');
    setPostDesc('');
    if (persisted || !auth.currentUser) {
      showToast(
        postKind === 'offer'
          ? 'Your equipment listing is now live for nearby farmers.'
          : 'Your requirement is posted — nearby owners can send offers.'
      );
    }
  };

  const handleChatSend = async (customText?: string, offerAmount?: number) => {
    if (!activeListing) return;
    const text = (customText ?? chatInput).trim();
    if (!text) return;

    const msgId = `msg_${Date.now()}`;
    const newMsg: ExchangeMessage = {
      id: msgId,
      senderName: userName || 'Vasavi Patlori',
      isMe: true,
      text,
      offerAmount,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    onSendMessage(activeListing.id, newMsg);
    setChatInput('');

    // Simulate instant courteous owner acknowledgment when replying to community members
    if (activeListing.ownerId !== (auth.currentUser?.uid || 'local-farmer')) {
      window.setTimeout(() => {
        onSendMessage(activeListing.id, {
          id: `reply_${Date.now()}`,
          senderName: activeListing.ownerName,
          isMe: false,
          text:
            activeListing.listingKind === 'offer'
              ? `Thanks ${userName.split(' ')[0]}! Received your message for ${activeListing.title}. We can confirm the slot and share exact pickup coordinates right after booking.`
              : `Thank you for reaching out! If you can support this requirement near ${activeListing.village}, let's confirm timing and rate.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }, 650);
    }

    // Only write inquiries to Firestore when the parent listing actually exists in Firestore
    if (auth.currentUser && persistedListingIds.includes(activeListing.id)) {
      try {
        await setDoc(doc(db, 'exchangeInquiries', msgId), {
          id: msgId,
          listingId: activeListing.id,
          senderId: auth.currentUser.uid,
          listingOwnerId: activeListing.ownerId,
          senderName: (userName || 'Farmer').slice(0, 80),
          message: text.slice(0, 400),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        showToast(formatFriendlyDbError(err));
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="glass-card-strong rounded-3xl p-6 sm:p-7 relative overflow-hidden bg-gradient-to-br from-white/95 via-[#F0F8F3]/90 to-[#DCF0E4]/85">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1B5E20]">
              <Handshake className="w-4 h-4" />
              <span>KisanLink · Farmer-to-Farmer Exchange</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-600">Telangana Rural Network</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 [text-wrap:balance]">
              Share Tractors, Tools & Requests Directly With Nearby Farmers
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Have an idle tractor, rotavator, or spraying drone? List it for rent or sharing. Need equipment for harvest week? Post a requirement and get instant offers from verified neighbors.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPostKind('need');
                setPostDeal('rent');
                setShowPostModal(true);
              }}
              className="px-4 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-sm font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
            >
              Post a Need
            </button>
            <button
              type="button"
              onClick={() => {
                setPostKind('offer');
                setPostDeal('rent');
                setShowPostModal(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-semibold shadow-md transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              List Equipment
            </button>
          </div>
        </div>

        {/* Clean metric strip */}
        <div className="relative z-10 grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-emerald-900/10 max-w-xl">
          <div>
            <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">{offerCount}</div>
            <div className="text-xs text-slate-600 font-medium">Available Offers</div>
          </div>
          <div>
            <div className="font-display text-2xl font-extrabold text-amber-700 tabular-nums">{needCount}</div>
            <div className="text-xs text-slate-600 font-medium">Farmer Requests</div>
          </div>
          <div>
            <div className="font-display text-2xl font-extrabold text-[#1B5E20] tabular-nums">{bookedCount}</div>
            <div className="text-xs text-slate-600 font-medium">Active Bookings</div>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm font-semibold text-[#1B5E20] shadow-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Smart Mutual Matches Strip */}
      {smartMatches.length > 0 && (
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#2E7D32]" />
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Instant Mutual Matches Near You
              </h2>
            </div>
            <span className="text-xs text-slate-500">Auto-paired by equipment type & distance</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {smartMatches.map(({ offer, need }) => (
              <div
                key={`${offer.id}-${need.id}`}
                className="p-4 rounded-2xl bg-gradient-to-r from-[#E8F5E9]/85 via-white/95 to-amber-50/75 border border-emerald-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-semibold text-[#1B5E20]">
                    {offer.category} Match · {offer.village} ↔ {need.village}
                  </div>
                  <div className="text-xs text-slate-800 truncate">
                    <strong>{offer.ownerName}</strong> has a {offer.category.toLowerCase()} ({formatINR(offer.priceAmount)}/{offer.priceUnit})
                  </div>
                  <div className="text-xs text-slate-600 truncate">
                    <strong>{need.ownerName}</strong> needs one ({formatINR(need.priceAmount)}/{need.priceUnit})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveListingId(offer.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                >
                  Connect
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search, Segmented Tabs & Category Filter Bar */}
      <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented View Toggle */}
          <div className="flex items-center gap-1 p-1 bg-slate-100/90 rounded-xl self-start">
            {[
              { id: 'all' as const, label: `All (${listings.length})` },
              { id: 'offer' as const, label: `Available (${offerCount})` },
              { id: 'need' as const, label: `Wanted (${needCount})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setKindTab(t.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  kindTab === t.id
                    ? 'bg-white text-[#1B5E20] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-1 lg:max-w-xl justify-end">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tractor, drone, Chevella..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white/95 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30"
              />
            </div>

            <select
              value={dealFilter}
              onChange={(e) => setDealFilter(e.target.value as 'all' | DealType)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white/95 text-xs font-semibold text-slate-700 cursor-pointer"
              aria-label="Filter by deal type"
            >
              <option value="all">All Deals</option>
              <option value="rent">Rent</option>
              <option value="share">Co-op Share</option>
              <option value="sell">For Sale</option>
              <option value="buy">Buying</option>
            </select>

            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white/95">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'nearest' | 'price_low' | 'recent')}
                className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                aria-label="Sort listings"
              >
                <option value="nearest">Nearest</option>
                <option value="price_low">Lowest Rate</option>
                <option value="recent">Newest</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200/60">
          {CATEGORY_OPTIONS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-[#1B5E20] text-white'
                  : 'bg-white/80 text-slate-600 hover:bg-emerald-50 hover:text-[#1B5E20]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Listings Grid */}
      {filteredListings.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-3">
          <Wheat className="w-10 h-10 text-emerald-600 mx-auto" />
          <h3 className="font-display font-bold text-slate-900 text-lg">No matching listings found</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Try clearing a filter or post your requirement so nearby farmers can respond directly with an offer.
          </p>
          <button
            type="button"
            onClick={() => {
              setKindTab('all');
              setCategory('All');
              setDealFilter('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl bg-[#1B5E20] text-white text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredListings.map((item) => {
            const isOffer = item.listingKind === 'offer';
            const msgCount = (threads[item.id] || []).length;
            return (
              <article
                key={item.id}
                onClick={() => setActiveListingId(item.id)}
                className="glass-card rounded-2xl overflow-hidden flex flex-col justify-between group cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
              >
                {/* Visual Header */}
                {item.imageUrl ? (
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
                      <span className="text-xs font-semibold">
                        {isOffer ? 'Available' : 'Wanted'} · {item.dealType.toUpperCase()}
                      </span>
                      <span className="text-[11px] font-medium text-white/90">{item.postedAgo}</span>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`h-36 w-full p-5 flex flex-col justify-between ${
                      isOffer
                        ? 'bg-gradient-to-br from-[#E8F5E9] to-[#D6EFE0]'
                        : 'bg-gradient-to-br from-amber-50 to-orange-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className={isOffer ? 'text-[#1B5E20]' : 'text-amber-800'}>
                        {isOffer ? 'Available Equipment' : 'Farmer Requirement'} · {item.dealType.toUpperCase()}
                      </span>
                      <span className="text-slate-500 font-medium">{item.postedAgo}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs ${
                          isOffer ? 'bg-white text-[#1B5E20]' : 'bg-white text-amber-700'
                        }`}
                      >
                        {item.category === 'Tractor' ? (
                          <Tractor className="w-6 h-6" />
                        ) : (
                          <Package className="w-6 h-6" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs text-slate-600 font-medium">{item.category}</div>
                        <div className="font-display font-bold text-slate-900 text-sm truncate">
                          {item.availableText}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Card Body */}
                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display font-bold text-slate-900 text-base leading-snug line-clamp-2">
                        {item.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-[#2E7D32] shrink-0" />
                      <span>{item.village}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.distanceKm} km away</span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>

                    <div className="text-[11px] font-medium text-slate-500 pt-0.5">
                      {item.specs.join(' · ')}
                    </div>
                  </div>

                  {/* Price & Owner Footer */}
                  <div className="pt-3.5 border-t border-slate-200/70 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-display text-xl font-extrabold text-[#1B5E20] tabular-nums">
                        {formatINR(item.priceAmount)}
                        <span className="text-xs font-medium text-slate-500">
                          {item.priceUnit === 'fixed' ? '' : `/${item.priceUnit}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-600 mt-0.5">
                        <span className="font-semibold truncate max-w-[110px]">{item.ownerName}</span>
                        {item.verified && <ShieldCheck className="w-3.5 h-3.5 text-[#2E7D32] shrink-0" />}
                        <span aria-hidden="true">·</span>
                        <Star className="w-3 h-3 text-amber-500 fill-amber-400 shrink-0" />
                        <span className="tabular-nums">{item.ownerRating.toFixed(1)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveListingId(item.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        item.status === 'booked'
                          ? 'bg-emerald-100 text-[#1B5E20]'
                          : isOffer
                            ? 'bg-[#1B5E20] hover:bg-[#2E7D32] text-white'
                            : 'bg-amber-600 hover:bg-amber-700 text-white'
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      {item.status === 'booked'
                        ? 'Booked'
                        : isOffer
                          ? `Chat${msgCount ? ` (${msgCount})` : ''}`
                          : 'Send Offer'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Slide-Over Listing Detail & Direct Farmer Negotiation Drawer */}
      {activeListing && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setActiveListingId(null)}
          />
          <aside className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl flex flex-col overflow-hidden">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-200 flex items-start justify-between gap-3 bg-gradient-to-r from-[#F0F7F4] to-white">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#1B5E20]">
                  {activeListing.listingKind === 'offer' ? 'Equipment Offer' : 'Farmer Requirement'} · {activeListing.category}
                </div>
                <h2 className="font-display font-bold text-slate-900 text-lg leading-snug mt-0.5">
                  {activeListing.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveListingId(null)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable details + messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {activeListing.imageUrl && (
                <img
                  src={activeListing.imageUrl}
                  alt={activeListing.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-52 object-cover rounded-2xl border border-slate-200/70"
                />
              )}

              <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#F0F7F4] border border-emerald-200/70">
                <div>
                  <div className="text-xs text-slate-600">
                    {activeListing.listingKind === 'offer' ? 'Listed Rate' : 'Target Budget'}
                  </div>
                  <div className="font-display text-2xl font-extrabold text-[#1B5E20] tabular-nums">
                    {formatINR(activeListing.priceAmount)}
                    <span className="text-xs font-medium text-slate-500">
                      {activeListing.priceUnit === 'fixed' ? ' total' : ` / ${activeListing.priceUnit}`}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onToggleBooked(activeListing.id);
                    showToast(
                      activeListing.status === 'booked'
                        ? 'Booking reopened for nearby farmers.'
                        : `Confirmed with ${activeListing.ownerName}! Pickup details unlocked.`
                    );
                  }}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    activeListing.status === 'booked'
                      ? 'bg-white border border-emerald-300 text-[#1B5E20]'
                      : 'bg-[#1B5E20] hover:bg-[#2E7D32] text-white'
                  }`}
                >
                  {activeListing.status === 'booked' ? 'Booked · Undo' : 'Confirm Booking'}
                </button>
              </div>

              <div className="space-y-2 text-sm text-slate-700 leading-relaxed">
                <p>{activeListing.description}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#2E7D32]" />
                    {activeListing.village} ({activeListing.distanceKm} km)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {activeListing.availableText}
                  </span>
                </div>
              </div>

              {/* Farmer Profile Strip */}
              <div className="p-3.5 rounded-2xl border border-slate-200/80 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 font-display font-bold text-slate-900 text-sm">
                    {activeListing.ownerName}
                    {activeListing.verified && <ShieldCheck className="w-4 h-4 text-[#2E7D32]" />}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {activeListing.completedDeals} completed farmer exchanges · {activeListing.ownerRating.toFixed(1)} rating
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                  Phone shared on confirm
                </span>
              </div>

              {/* Direct Negotiation Thread */}
              <div className="space-y-3 pt-2 border-t border-slate-200/80">
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  Direct Farmer Messages
                </h3>

                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {(threads[activeListing.id] || []).length === 0 ? (
                    <div className="text-xs text-slate-500 p-3 rounded-xl bg-slate-50 border border-slate-100">
                      Start a direct chat with {activeListing.ownerName} to agree on timing, fuel, or rate.
                    </div>
                  ) : (
                    (threads[activeListing.id] || []).map((m) => (
                      <div
                        key={m.id}
                        className={`flex ${m.isMe ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            m.isMe
                              ? 'bg-[#1B5E20] text-white rounded-br-sm'
                              : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                          }`}
                        >
                          <div className="font-semibold opacity-80 text-[10px] mb-0.5">
                            {m.senderName} · {m.time}
                          </div>
                          <div>{m.text}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Quick Negotiation Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {(activeListing.listingKind === 'offer'
                    ? [
                        'Is it available tomorrow morning?',
                        `Can you do ${formatINR(Math.round(activeListing.priceAmount * 0.9))}/${activeListing.priceUnit}?`,
                        'Does rate include diesel & driver?',
                      ]
                    : [
                        'I have this ready — available tomorrow!',
                        `I can fulfill for ${formatINR(activeListing.priceAmount)}/${activeListing.priceUnit}.`,
                        'Can we confirm pickup time?',
                      ]
                  ).map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      onClick={() => handleChatSend(quick)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[11px] font-semibold text-[#1B5E20] transition-colors cursor-pointer"
                    >
                      {quick}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleChatSend();
              }}
              className="p-4 border-t border-slate-200 bg-white flex items-center gap-2.5"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Message ${activeListing.ownerName}...`}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 focus:bg-white"
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                Send
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* Post Equipment / Post Need Modal */}
      {showPostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="glass-card-strong rounded-3xl p-6 max-w-lg w-full space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-900 text-lg">
                {postKind === 'offer' ? 'List Your Farm Equipment' : 'Post an Equipment Requirement'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setPostKind('offer')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  postKind === 'offer' ? 'bg-white text-[#1B5E20] shadow-xs' : 'text-slate-600'
                }`}
              >
                I Have Equipment
              </button>
              <button
                type="button"
                onClick={() => setPostKind('need')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  postKind === 'need' ? 'bg-white text-amber-800 shadow-xs' : 'text-slate-600'
                }`}
              >
                I Need Equipment
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value as EquipmentCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
                  >
                    {CATEGORY_OPTIONS.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Deal Type</label>
                  <select
                    value={postDeal}
                    onChange={(e) => setPostDeal(e.target.value as DealType)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
                  >
                    <option value="rent">Rent</option>
                    <option value="share">Co-op Share</option>
                    {postKind === 'offer' ? (
                      <option value="sell">Sell</option>
                    ) : (
                      <option value="buy">Buy</option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder={
                    postKind === 'offer'
                      ? 'e.g. John Deere 5050D Tractor with Trolley'
                      : 'e.g. Need Tractor with Rotavator for 2 Acres'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Details</label>
                <textarea
                  rows={3}
                  required
                  value={postDesc}
                  onChange={(e) => setPostDesc(e.target.value)}
                  placeholder="Share condition, timing, fuel terms, or crop load details..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {postKind === 'offer' ? 'Rate (₹)' : 'Budget (₹)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={postPrice}
                    onChange={(e) => setPostPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Per Unit</label>
                  <select
                    value={postUnit}
                    onChange={(e) => setPostUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    <option value="hr">hour</option>
                    <option value="day">day</option>
                    <option value="acre">acre</option>
                    <option value="crate">crate</option>
                    <option value="fixed">total</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Village / Belt</label>
                  <input
                    type="text"
                    required
                    value={postVillage}
                    onChange={(e) => setPostVillage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={postWithDriver}
                  onChange={(e) => setPostWithDriver(e.target.checked)}
                  className="w-4 h-4 accent-[#1B5E20] rounded"
                />
                {postKind === 'offer' ? 'Includes driver / operator' : 'Need driver / operator included'}
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPostModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold shadow-sm cursor-pointer"
                >
                  {postKind === 'offer' ? 'Publish Listing' : 'Post Requirement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
