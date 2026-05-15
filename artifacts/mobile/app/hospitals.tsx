import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import Fuse from "fuse.js";
import React, { useEffect, useMemo, useState } from "react";
import { Picker } from "@react-native-picker/picker";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useReadable } from "@/context/ScreenReaderContext";
import { api } from "@/services/api";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";
import {
  CAIRO_FALLBACK,
  CITY_FALLBACKS,
  type CityFallback,
  type GpsCoords,
  requestLocation,
} from "@/services/locationService";
import { formatKm, haversineKm } from "@/utils/distance";
import {
  formatScheduleList,
  getOpenStatus,
  statusBadge,
  type WeeklySchedule,
} from "@/utils/schedule";

export interface HospitalRow {
  id: string;
  name: string;
  address: string;
  city: string;
  governorate: string;
  lat: number;
  lng: number;
  phone: string | null;
  website: string | null;
  specialties: string[];
  schedule: WeeklySchedule;
  reservationFee: number;
  description: string | null;
  avgRating: number | null;
  reviewCount: number;
}

type SortKey = "distance" | "rating" | "price";
type PriceTier = "all" | "free" | "cheap" | "moderate" | "premium";

interface PriceTierDef {
  key: PriceTier;
  labelKey: string;
  min: number;
  max: number;
}

const PRICE_TIERS: PriceTierDef[] = [
  { key: "all", labelKey: "hospitals.anyPrice", min: 0, max: Infinity },
  { key: "free", labelKey: "hospitals.priceFree", min: 0, max: 0 },
  { key: "cheap", labelKey: "hospitals.priceTier1", min: 1, max: 100 },
  { key: "moderate", labelKey: "hospitals.priceTier2", min: 100, max: 250 },
  { key: "premium", labelKey: "hospitals.priceTier3", min: 250, max: Infinity },
];

export default function HospitalsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  useReadable(t("a11y.hospitalsSummary"));
  const toast = useToast();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const { psych } = useLocalSearchParams<{ psych?: string }>();
  const psychOnly = psych === "1";

  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [coords, setCoords] = useState<GpsCoords>(CAIRO_FALLBACK);
  const [coordsApprox, setCoordsApprox] = useState(true);
  const [fallbackCityId, setFallbackCityId] = useState<string>("cairo");
  const [governorateFilter, setGovernorateFilter] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [priceTier, setPriceTier] = useState<PriceTier>("all");
  const [minRating, setMinRating] = useState(0);
  const [sort, setSort] = useState<SortKey>("distance");

  const governorates = useMemo(() => {
    const set = new Set<string>();
    for (const h of hospitals) if (h.governorate) set.add(h.governorate);
    return Array.from(set).sort();
  }, [hospitals]);

  function pickCity(city: CityFallback) {
    setFallbackCityId(city.id);
    setCoords(city.coords);
    setCoordsApprox(true);
    // When user picks a city manually, default the governorate filter to match
    // (but only if that governorate exists in the loaded list)
    const matchGov = governorates.find(
      (g) => g.toLowerCase() === city.label.toLowerCase(),
    );
    if (matchGov) setGovernorateFilter(matchGov);
  }

  // Debounce search input to keep filtering snappy
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim().toLowerCase()), 200);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get<{ hospitals: HospitalRow[] }>("/hospitals");
        if (!cancelled) setHospitals(res.hospitals);
      } catch (e) {
        if (!cancelled) toast.error(t("hospitals.loadFailed"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await requestLocation();
      if (cancelled) return;
      if (result.coords) {
        setCoords(result.coords);
        setCoordsApprox(false);
      } else {
        // Keep whatever city the user already picked (default cairo)
        setCoordsApprox(true);
        if (result.status === "denied") {
          toast.info(t("hospitals.pickCityHint"));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [toast]);

  const fuse = useMemo(
    () =>
      new Fuse(hospitals, {
        keys: [
          { name: "name", weight: 0.45 },
          { name: "specialties", weight: 0.3 },
          { name: "address", weight: 0.15 },
          { name: "city", weight: 0.05 },
          { name: "governorate", weight: 0.05 },
        ],
        threshold: 0.4,
        ignoreLocation: true,
        includeScore: false,
      }),
    [hospitals],
  );

  const enriched = useMemo(() => {
    const now = new Date();
    const base = debouncedSearch
      ? fuse.search(debouncedSearch).map((r) => r.item)
      : hospitals;
    return base
      .map((h) => {
        const distanceKm = haversineKm(coords, { lat: h.lat, lng: h.lng });
        const open = getOpenStatus(h.schedule, now, t);
        return { ...h, distanceKm, openStatus: open };
      })
      .filter((h) => {
        if (openOnly && !h.openStatus.isOpen) return false;
        const tier = PRICE_TIERS.find((t) => t.key === priceTier)!;
        if (priceTier !== "all") {
          if (priceTier === "free" && h.reservationFee !== 0) return false;
          if (priceTier !== "free") {
            if (h.reservationFee < tier.min || h.reservationFee > tier.max)
              return false;
          }
        }
        if (minRating > 0 && (h.avgRating ?? 0) < minRating) return false;
        if (governorateFilter && h.governorate !== governorateFilter) return false;
        if (psychOnly) {
          const hasPsych = h.specialties.some((s) =>
            /psych|mental|behavior/i.test(s),
          );
          if (!hasPsych) return false;
        }
        return true;
      });
  }, [hospitals, coords, debouncedSearch, openOnly, priceTier, minRating, governorateFilter, fuse, psychOnly]);

  const sorted = useMemo(() => {
    const arr = [...enriched];
    if (sort === "distance") arr.sort((a, b) => a.distanceKm - b.distanceKm);
    else if (sort === "rating")
      arr.sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0));
    else if (sort === "price")
      arr.sort((a, b) => a.reservationFee - b.reservationFee);
    return arr;
  }, [enriched, sort]);

  function callHospital(phone: string | null) {
    if (!phone) {
      toast.info(t("hospitals.noPhone"));
      return;
    }
    Linking.openURL(`tel:${phone}`);
  }

  function openDirections(h: { name: string; lat: number; lng: number }) {
    const query = encodeURIComponent(h.name);
    const url =
      Platform.OS === "ios"
        ? `maps://?ll=${h.lat},${h.lng}&q=${query}`
        : `https://www.google.com/maps/search/?api=1&query=${h.lat},${h.lng}&query_place_id=${query}`;
    Linking.openURL(url);
  }

  function renderItem({ item }: { item: typeof sorted[number] }) {
    const isOpen = item.openStatus.isOpen;
    return (
      <TouchableOpacity
        style={[
          styles.card,
          { backgroundColor: c.card, borderColor: c.border },
        ]}
        onPress={() =>
          router.push({
            pathname: "/hospital-detail",
            params: { id: item.id },
          })
        }
        activeOpacity={0.85}
      >
        <View style={styles.cardHeader}>
          <Text
            style={[styles.hospitalName, { color: c.foreground }]}
            numberOfLines={2}
          >
            {item.name}
          </Text>
          <View
            style={[
              styles.openBadge,
              {
                backgroundColor: isOpen ? c.success + "20" : c.muted,
                borderColor: isOpen ? c.success : c.border,
              },
            ]}
          >
            <View
              style={[
                styles.openDot,
                { backgroundColor: isOpen ? c.success : c.mutedForeground },
              ]}
            />
            <Text
              style={[
                styles.openText,
                { color: isOpen ? c.success : c.mutedForeground },
              ]}
              numberOfLines={1}
            >
              {statusBadge(item.openStatus, t)}
            </Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Feather name="map-pin" size={12} color={c.mutedForeground} />
          <Text
            style={[styles.metaText, { color: c.mutedForeground }]}
            numberOfLines={1}
          >
            {item.address}
          </Text>
        </View>

        <View style={styles.metaPills}>
          <View style={[styles.pill, { backgroundColor: c.primary + "15" }]}>
            <Feather name="navigation" size={11} color={c.primary} />
            <Text style={[styles.pillText, { color: c.primary }]}>
              {formatKm(item.distanceKm)}
            </Text>
          </View>
          {item.avgRating != null && (
            <View style={[styles.pill, { backgroundColor: c.warning + "15" }]}>
              <Feather name="star" size={11} color={c.warning} />
              <Text style={[styles.pillText, { color: c.warning }]}>
                {item.avgRating.toFixed(1)} · {item.reviewCount}
              </Text>
            </View>
          )}
          <View style={[styles.pill, { backgroundColor: c.muted }]}>
            <Feather name="dollar-sign" size={11} color={c.foreground} />
            <Text style={[styles.pillText, { color: c.foreground }]}>
              {item.reservationFee === 0
                ? t("hospitals.priceFree")
                : `${item.reservationFee} ${t("hospitals.egp")}`}
            </Text>
          </View>
        </View>

        <View style={styles.specialties}>
          {item.specialties.slice(0, 3).map((s) => (
            <View
              key={s}
              style={[
                styles.specialtyPill,
                { backgroundColor: c.muted, borderColor: c.border },
              ]}
            >
              <Text
                style={[styles.specialtyText, { color: c.foreground }]}
                numberOfLines={1}
              >
                {s}
              </Text>
            </View>
          ))}
          {item.specialties.length > 3 && (
            <Text style={[styles.specialtyMore, { color: c.mutedForeground }]}>
              +{item.specialties.length - 3} {t("common.more")}
            </Text>
          )}
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: c.primary }]}
            onPress={() => callHospital(item.phone)}
          >
            <Feather name="phone" size={14} color={c.primaryForeground} />
            <Text style={[styles.actionText, { color: c.primaryForeground }]}>
              {t("hospitals.call")}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: c.muted, borderWidth: 1, borderColor: c.border },
            ]}
            onPress={() => openDirections(item)}
          >
            <Feather name="navigation-2" size={14} color={c.foreground} />
            <Text style={[styles.actionText, { color: c.foreground }]}>
              {t("hospitals.directions")}
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + topPaddingWeb + 12,
            backgroundColor: c.background,
            borderBottomColor: c.border,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={8}
        >
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.foreground }]} numberOfLines={1}>
          {psychOnly ? t("hospitals.psychTitle") : t("hospitals.nearbyTitle")}
        </Text>
        <View style={{ width: 30 }} />
      </View>

      {psychOnly && (
        <View style={[{
          flexDirection: "row", alignItems: "center", gap: 8,
          marginHorizontal: 16, marginTop: 8, padding: 10,
          borderRadius: 10, borderWidth: 1,
          backgroundColor: c.secondary + "15", borderColor: c.secondary,
        }]}>
          <Feather name="heart" size={14} color={c.secondary} />
          <Text style={{ flex: 1, fontSize: 12, fontFamily: "Inter_500Medium", color: c.foreground, lineHeight: 17 }}>
            {t("hospitals.psychInfo")}
          </Text>
          <TouchableOpacity onPress={() => router.replace("/hospitals")} hitSlop={6}>
            <Feather name="x" size={14} color={c.mutedForeground} />
          </TouchableOpacity>
        </View>
      )}

      <View style={{ padding: 16, paddingTop: 12, gap: 10 }}>
        <View
          style={[
            styles.searchBar,
            { backgroundColor: c.card, borderColor: c.border },
          ]}
        >
          <Feather name="search" size={16} color={c.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: c.foreground }]}
            placeholder={t("hospitals.searchPh")}
            placeholderTextColor={c.mutedForeground}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")} hitSlop={8}>
              <Feather name="x-circle" size={16} color={c.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filterRow}>
          <FilterPill
            active={openOnly}
            label={t("hospitals.openNow")}
            icon="clock"
            onPress={() => setOpenOnly((v) => !v)}
          />
          <View style={{ flex: 1 }} />
          <SortPill value={sort} onChange={setSort} />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6, alignItems: "center", paddingRight: 12 }}
        >
          {PRICE_TIERS.map((tier) => {
            const active = priceTier === tier.key;
            return (
              <TouchableOpacity
                key={tier.key}
                onPress={() => setPriceTier(tier.key)}
                style={[
                  styles.cityPill,
                  {
                    backgroundColor: active ? c.primary : c.card,
                    borderColor: active ? c.primary : c.border,
                  },
                ]}
              >
                <Feather
                  name="dollar-sign"
                  size={11}
                  color={active ? c.primaryForeground : c.mutedForeground}
                />
                <Text
                  style={[
                    styles.cityPillText,
                    { color: active ? c.primaryForeground : c.foreground },
                  ]}
                >
                  {t(tier.labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6, alignItems: "center", paddingRight: 12 }}
        >
          {[0, 3, 4, 4.5].map((r) => {
            const active = minRating === r;
            const label = r === 0 ? t("hospitals.anyRating") : `${r}★+`;
            return (
              <TouchableOpacity
                key={r}
                onPress={() => setMinRating(r)}
                style={[
                  styles.cityPill,
                  {
                    backgroundColor: active ? c.warning : c.card,
                    borderColor: active ? c.warning : c.border,
                  },
                ]}
              >
                <Feather
                  name="star"
                  size={11}
                  color={active ? c.primaryForeground : c.mutedForeground}
                />
                <Text
                  style={[
                    styles.cityPillText,
                    { color: active ? c.primaryForeground : c.foreground },
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {coordsApprox && (
          <View style={[styles.locationBanner, { backgroundColor: c.warning + "15", borderColor: c.warning }]}>
            <Feather name="map-pin" size={13} color={c.warning} />
            <Text style={[styles.locationBannerText, { color: c.warning }]} numberOfLines={2}>
              {t("hospitals.distanceHint")}
            </Text>
          </View>
        )}

        {coordsApprox && (
          <View style={styles.cityRow}>
            {CITY_FALLBACKS.map((city) => {
              const active = fallbackCityId === city.id;
              return (
                <TouchableOpacity
                  key={city.id}
                  onPress={() => pickCity(city)}
                  style={[
                    styles.cityPill,
                    {
                      backgroundColor: active ? c.primary : c.card,
                      borderColor: active ? c.primary : c.border,
                    },
                  ]}
                >
                  <Feather
                    name="map-pin"
                    size={11}
                    color={active ? c.primaryForeground : c.mutedForeground}
                  />
                  <Text
                    style={[
                      styles.cityPillText,
                      {
                        color: active ? c.primaryForeground : c.foreground,
                      },
                    ]}
                  >
                    {city.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {governorates.length > 1 && (
          <View style={{
            flexDirection: "row", alignItems: "center", gap: 8,
            backgroundColor: c.card, borderColor: c.border, borderWidth: 1,
            borderRadius: 10, paddingHorizontal: 12,
          }}>
            <Feather name="map-pin" size={14} color={c.mutedForeground} />
            <Text style={{ fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground }}>
              {t("hospitals.city")}
            </Text>
            <View style={{ flex: 1 }}>
              <Picker
                selectedValue={governorateFilter ?? "__all__"}
                onValueChange={(v) =>
                  setGovernorateFilter(v === "__all__" ? null : String(v))
                }
                style={{ color: c.foreground, backgroundColor: "transparent" }}
                dropdownIconColor={c.mutedForeground}
                mode="dropdown"
              >
                <Picker.Item label={t("hospitals.allCities")} value="__all__" />
                {governorates.map((g) => (
                  <Picker.Item key={g} label={g} value={g} />
                ))}
              </Picker>
            </View>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={c.primary} />
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(h) => h.id}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 32 },
          ]}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="search" size={36} color={c.border} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                {t("hospitals.noMatch")}
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

function FilterPill({
  active,
  label,
  icon,
  onPress,
}: {
  active: boolean;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.filterPill,
        {
          backgroundColor: active ? c.primary : c.card,
          borderColor: active ? c.primary : c.border,
        },
      ]}
    >
      <Feather
        name={icon}
        size={12}
        color={active ? c.primaryForeground : c.mutedForeground}
      />
      <Text
        style={[
          styles.filterPillText,
          {
            color: active ? c.primaryForeground : c.foreground,
          },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const SORT_OPTIONS: Array<{ key: SortKey; labelKey: string; icon: keyof typeof Feather.glyphMap }> = [
  { key: "distance", labelKey: "hospitals.sortClosest", icon: "navigation" },
  { key: "rating", labelKey: "hospitals.sortTopRated", icon: "star" },
  { key: "price", labelKey: "hospitals.sortCheapest", icon: "dollar-sign" },
];

function SortPill({ value, onChange }: { value: SortKey; onChange: (v: SortKey) => void }) {
  const c = useColors();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const current = SORT_OPTIONS.find((o) => o.key === value)!;
  return (
    <View>
      <TouchableOpacity
        onPress={() => setOpen((v) => !v)}
        style={[
          styles.filterPill,
          { backgroundColor: c.card, borderColor: c.border },
        ]}
      >
        <Feather name={current.icon} size={12} color={c.primary} />
        <Text style={[styles.filterPillText, { color: c.foreground }]}>
          {t(current.labelKey)}
        </Text>
        <Feather name="chevron-down" size={12} color={c.mutedForeground} />
      </TouchableOpacity>
      {open && (
        <View
          style={[
            styles.sortMenu,
            { backgroundColor: c.card, borderColor: c.border },
          ]}
        >
          {SORT_OPTIONS.map((o) => (
            <TouchableOpacity
              key={o.key}
              style={styles.sortMenuRow}
              onPress={() => {
                onChange(o.key);
                setOpen(false);
              }}
            >
              <Feather
                name={o.icon}
                size={12}
                color={value === o.key ? c.primary : c.mutedForeground}
              />
              <Text
                style={[
                  styles.sortMenuText,
                  {
                    color: value === o.key ? c.primary : c.foreground,
                    fontFamily:
                      value === o.key
                        ? "Inter_600SemiBold"
                        : "Inter_500Medium",
                  },
                ]}
              >
                {t(o.labelKey)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: { width: 30, alignItems: "flex-start" },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    flex: 1,
    textAlign: "center",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    paddingVertical: 0,
  },
  filterRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  filterPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  sortMenu: {
    position: "absolute",
    right: 0,
    top: "100%",
    marginTop: 6,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 6,
    minWidth: 150,
    zIndex: 10,
    ...(Platform.OS === "web"
      ? ({ boxShadow: "0 6px 18px rgba(0,0,0,0.15)" } as object)
      : { elevation: 4 }),
  },
  sortMenuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  sortMenuText: { fontSize: 13 },
  locationBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 8,
    borderWidth: 1,
    borderRadius: 8,
  },
  locationBannerText: { fontSize: 12, fontFamily: "Inter_500Medium", flex: 1 },
  cityRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  cityPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  cityPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  govPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    marginRight: 6,
  },
  govPillText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { paddingHorizontal: 16, gap: 12 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  hospitalName: { fontSize: 15, fontFamily: "Inter_700Bold", flex: 1 },
  openBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    maxWidth: 160,
  },
  openDot: { width: 6, height: 6, borderRadius: 3 },
  openText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  metaPills: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pillText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  specialties: { flexDirection: "row", gap: 6, flexWrap: "wrap", alignItems: "center" },
  specialtyPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: 130,
  },
  specialtyText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  specialtyMore: { fontSize: 11, fontFamily: "Inter_500Medium" },
  actionRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  actionText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  emptyState: { paddingTop: 60, alignItems: "center", gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
