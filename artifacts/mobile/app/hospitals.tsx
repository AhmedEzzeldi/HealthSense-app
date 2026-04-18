import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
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
import colors from "@/constants/colors";

interface Hospital {
  id: string;
  name: string;
  address: string;
  distance: string;
  phone: string;
  rating: number;
  openNow: boolean;
  specialties: string[];
}

const MOCK_HOSPITALS: Hospital[] = [
  {
    id: "h1",
    name: "Cairo University Hospital",
    address: "Kasr El Aini St, Cairo Governorate",
    distance: "1.2 km",
    phone: "+20 2 2365 1078",
    rating: 4.3,
    openNow: true,
    specialties: ["General Medicine", "Emergency", "Cardiology", "Neurology"],
  },
  {
    id: "h2",
    name: "Ain Shams University Hospital",
    address: "Abbasia, Cairo Governorate",
    distance: "3.5 km",
    phone: "+20 2 2402 4020",
    rating: 4.1,
    openNow: true,
    specialties: ["Pediatrics", "Oncology", "Emergency", "Surgery"],
  },
  {
    id: "h3",
    name: "El Agouza Hospital",
    address: "Agouza, Giza Governorate",
    distance: "5.1 km",
    phone: "+20 2 3748 3590",
    rating: 3.9,
    openNow: false,
    specialties: ["General Practice", "Orthopedics", "Ophthalmology"],
  },
  {
    id: "h4",
    name: "Cleopatra Hospital",
    address: "Heliopolis, Cairo Governorate",
    distance: "7.8 km",
    phone: "+20 2 2414 6789",
    rating: 4.6,
    openNow: true,
    specialties: ["Maternity", "Dermatology", "Urology", "Cardiology"],
  },
  {
    id: "h5",
    name: "Al Salam International Hospital",
    address: "Maadi, Cairo Governorate",
    distance: "9.2 km",
    phone: "+20 2 2524 0250",
    rating: 4.5,
    openNow: true,
    specialties: ["Emergency", "ICU", "Rheumatology", "ENT"],
  },
];

export default function HospitalsScreen() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);

  const filtered = MOCK_HOSPITALS.filter(
    (h) =>
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.address.toLowerCase().includes(search.toLowerCase())
  ).filter((h) => !filterOpen || h.openNow);

  function callHospital(phone: string) {
    Linking.openURL(`tel:${phone}`);
  }

  function openDirections(name: string) {
    const query = encodeURIComponent(name);
    const url = Platform.OS === "ios"
      ? `maps://?q=${query}`
      : `https://maps.google.com/?q=${query}`;
    Linking.openURL(url);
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
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Nearby Hospitals</Text>
        <View style={{ width: 30 }} />
      </View>

      <View style={{ padding: 16, paddingTop: 12, paddingBottom: 0, gap: 10 }}>
        <View style={[styles.searchBar, { backgroundColor: c.card, borderColor: c.border }]}>
          <Feather name="search" size={16} color={c.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: c.foreground }]}
            placeholder="Search hospitals..."
            placeholderTextColor={c.mutedForeground}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <TouchableOpacity
          style={[
            styles.filterBtn,
            {
              backgroundColor: filterOpen ? c.primary : c.card,
              borderColor: filterOpen ? c.primary : c.border,
            },
          ]}
          onPress={() => setFilterOpen(!filterOpen)}
        >
          <Feather name="clock" size={14} color={filterOpen ? "#fff" : c.mutedForeground} />
          <Text style={[styles.filterText, { color: filterOpen ? "#fff" : c.mutedForeground }]}>
            Open Now
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.resultCount, { color: c.mutedForeground }]}>
          {filtered.length} hospital{filtered.length !== 1 ? "s" : ""} found
        </Text>
        {filtered.map((hospital) => (
          <HospitalCard
            key={hospital.id}
            hospital={hospital}
            onCall={() => callHospital(hospital.phone)}
            onDirections={() => openDirections(hospital.name)}
          />
        ))}
        {filtered.length === 0 && (
          <View style={styles.emptyState}>
            <Feather name="map-pin" size={40} color={c.border} />
            <Text style={[styles.emptyTitle, { color: c.foreground }]}>No Hospitals Found</Text>
            <Text style={[styles.emptySub, { color: c.mutedForeground }]}>Try adjusting your search or filters.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function HospitalCard({
  hospital,
  onCall,
  onDirections,
}: {
  hospital: Hospital;
  onCall: () => void;
  onDirections: () => void;
}) {
  const c = colors.light;
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={styles.cardTop}>
        <View style={[styles.hospitalIcon, { backgroundColor: c.primary + "15" }]}>
          <Feather name="plus-square" size={22} color={c.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.hospitalName, { color: c.foreground }]}>{hospital.name}</Text>
          <Text style={[styles.hospitalAddress, { color: c.mutedForeground }]}>{hospital.address}</Text>
        </View>
        <View
          style={[
            styles.openBadge,
            { backgroundColor: hospital.openNow ? c.success + "15" : c.muted },
          ]}
        >
          <View
            style={[
              styles.openDot,
              { backgroundColor: hospital.openNow ? c.success : c.mutedForeground },
            ]}
          />
          <Text
            style={[
              styles.openText,
              { color: hospital.openNow ? c.success : c.mutedForeground },
            ]}
          >
            {hospital.openNow ? "Open" : "Closed"}
          </Text>
        </View>
      </View>

      <View style={styles.cardMeta}>
        <View style={styles.metaItem}>
          <Feather name="map-pin" size={13} color={c.mutedForeground} />
          <Text style={[styles.metaText, { color: c.mutedForeground }]}>{hospital.distance}</Text>
        </View>
        <View style={styles.metaItem}>
          <Feather name="star" size={13} color="#FFA726" />
          <Text style={[styles.metaText, { color: c.mutedForeground }]}>{hospital.rating}</Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 4 }}>
        {hospital.specialties.map((sp, i) => (
          <View key={i} style={[styles.specialtyChip, { backgroundColor: c.muted }]}>
            <Text style={[styles.specialtyText, { color: c.mutedForeground }]}>{sp}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.cardActions}>
        <TouchableOpacity
          style={[styles.callBtn, { backgroundColor: c.success + "15", borderColor: c.success }]}
          onPress={onCall}
        >
          <Feather name="phone" size={15} color={c.success} />
          <Text style={[styles.callBtnText, { color: c.success }]}>Call</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.dirBtn, { backgroundColor: c.primary }]}
          onPress={onDirections}
        >
          <Feather name="navigation" size={15} color="#fff" />
          <Text style={styles.dirBtnText}>Directions</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    gap: 8,
    height: 46,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignSelf: "flex-start",
  },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  list: { padding: 16, gap: 12 },
  resultCount: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 4 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  hospitalIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  hospitalName: { fontSize: 15, fontFamily: "Inter_700Bold", marginBottom: 2 },
  hospitalAddress: { fontSize: 12, fontFamily: "Inter_400Regular" },
  openBadge: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  openDot: { width: 6, height: 6, borderRadius: 3 },
  openText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  cardMeta: { flexDirection: "row", gap: 16 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  specialtyChip: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginRight: 6 },
  specialtyText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  cardActions: { flexDirection: "row", gap: 10 },
  callBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderRadius: 12, paddingVertical: 10 },
  callBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  dirBtn: { flex: 2, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 12, paddingVertical: 10 },
  dirBtnText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  emptyState: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptySub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
