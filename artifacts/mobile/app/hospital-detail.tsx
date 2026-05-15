import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";
import {
  formatScheduleList,
  getOpenStatus,
  statusBadge,
  type WeeklySchedule,
} from "@/utils/schedule";

interface Hospital {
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

interface ClinicLite {
  id: string;
  name: string;
  specialty: string;
  fee: number;
  doctorName: string | null;
}

interface Review {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export default function HospitalDetailScreen() {
  const c = useColors();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id;
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [clinics, setClinics] = useState<ClinicLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadDetail() {
    if (!id) return;
    try {
      setLoading(true);
      const res = await api.get<{ hospital: Hospital; reviews: Review[] }>(
        `/hospitals/${encodeURIComponent(id)}`,
      );
      setHospital(res.hospital);
      setReviews(res.reviews);
      try {
        const cRes = await api.get<{ clinics: ClinicLite[] }>(
          `/clinics/by-hospital/${encodeURIComponent(id)}`,
        );
        setClinics(cRes.clinics);
      } catch {}
    } catch (e) {
      toast.error(t("hospitals.loadFailedSingle"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function submitReview() {
    if (!user || !hospital) return;
    if (rating < 1) {
      toast.error(t("hospitals.pleaseRate"));
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/hospitals/${encodeURIComponent(hospital.id)}/reviews`, {
        userId: user.id,
        userName: user.name,
        rating,
        comment: comment.trim() || null,
      });
      setRating(0);
      setComment("");
      toast.success(t("hospitals.reviewSubmitted"));
      await loadDetail();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  function call() {
    if (!hospital?.phone) {
      toast.info(t("hospitals.noPhone"));
      return;
    }
    Linking.openURL(`tel:${hospital.phone}`);
  }

  function openDirections() {
    if (!hospital) return;
    const url =
      Platform.OS === "ios"
        ? `maps://?ll=${hospital.lat},${hospital.lng}&q=${encodeURIComponent(hospital.name)}`
        : `https://www.google.com/maps/search/?api=1&query=${hospital.lat},${hospital.lng}`;
    Linking.openURL(url);
  }

  function openWebsite() {
    if (hospital?.website) Linking.openURL(hospital.website);
  }

  if (loading || !hospital) {
    return (
      <View style={[styles.flex, styles.center, { backgroundColor: c.background }]}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }

  const openStatus = getOpenStatus(hospital.schedule, undefined, t);
  const scheduleList = formatScheduleList(hospital.schedule, t);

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
        <TouchableOpacity onPress={() => router.back()} hitSlop={8} style={{ width: 30 }}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.foreground }]} numberOfLines={1}>
          {t("hospitals.detailsTitle")}
        </Text>
        <View style={{ width: 30 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 14 }}
      >
        <View style={[styles.heroCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.name, { color: c.foreground }]}>{hospital.name}</Text>
          <View style={[styles.openBadge, {
            backgroundColor: openStatus.isOpen ? c.success + "20" : c.muted,
            borderColor: openStatus.isOpen ? c.success : c.border,
          }]}>
            <View style={[styles.openDot, {
              backgroundColor: openStatus.isOpen ? c.success : c.mutedForeground,
            }]} />
            <Text style={[styles.openText, {
              color: openStatus.isOpen ? c.success : c.mutedForeground,
            }]}>
              {statusBadge(openStatus, t)}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Feather name="map-pin" size={13} color={c.mutedForeground} />
            <Text style={[styles.metaText, { color: c.mutedForeground }]}>
              {hospital.address}
            </Text>
          </View>
          {hospital.avgRating != null && (
            <View style={styles.ratingRow}>
              <Feather name="star" size={14} color={c.warning} />
              <Text style={[styles.ratingText, { color: c.foreground }]}>
                {hospital.avgRating.toFixed(1)}
              </Text>
              <Text style={[styles.metaText, { color: c.mutedForeground }]}>
                · {t("hospitals.reviewCount", { count: hospital.reviewCount })}
              </Text>
            </View>
          )}
          {hospital.description && (
            <Text style={[styles.description, { color: c.foreground }]}>
              {hospital.description}
            </Text>
          )}
        </View>

        <View style={styles.actionsRow}>
          <ActionButton icon="phone" label={t("hospitals.call")} onPress={call} primary />
          <ActionButton icon="navigation-2" label={t("hospitals.directions")} onPress={openDirections} />
          {hospital.website && (
            <ActionButton icon="globe" label={t("hospitals.website")} onPress={openWebsite} />
          )}
        </View>

        <Section title={t("hospitals.feeTitle")}>
          <Text style={[styles.bigStat, { color: c.foreground }]}>
            {hospital.reservationFee === 0
              ? t("hospitals.priceFree")
              : `${hospital.reservationFee} ${t("hospitals.egp")}`}
          </Text>
          <Text style={[styles.metaText, { color: c.mutedForeground }]}>
            {t("hospitals.feeNote")}
          </Text>
        </Section>

        <Section title={t("hospitals.specialtiesTitle")}>
          <View style={styles.specialtyWrap}>
            {hospital.specialties.map((s) => (
              <View
                key={s}
                style={[styles.specialtyPill, { backgroundColor: c.muted, borderColor: c.border }]}
              >
                <Text style={[styles.specialtyText, { color: c.foreground }]}>{s}</Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title={t("hospitals.clinicsTitle")}>
          {clinics.length === 0 ? (
            <Text style={[styles.metaText, { color: c.mutedForeground }]}>
              {t("hospitals.noClinics")}
            </Text>
          ) : (
            clinics.map((cl) => (
              <View
                key={cl.id}
                style={[styles.clinicRow, { borderColor: c.border }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.clinicName, { color: c.foreground }]} numberOfLines={1}>
                    {cl.name}
                  </Text>
                  <Text style={[styles.clinicMeta, { color: c.mutedForeground }]} numberOfLines={1}>
                    {cl.doctorName || "—"} · {cl.specialty} · {cl.fee} {t("hospitals.egp")}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: "/clinic-book",
                      params: { clinicId: cl.id },
                    })
                  }
                  style={[styles.bookBtn, { backgroundColor: c.primary }]}
                  accessibilityRole="button"
                  accessibilityLabel={t("hospitals.bookWith", { doctor: cl.doctorName || cl.name })}
                >
                  <Feather name="calendar" size={13} color={c.primaryForeground} />
                  <Text style={[styles.bookText, { color: c.primaryForeground }]}>
                    {t("clinics.book")}
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </Section>

        <Section title={t("hospitals.hoursTitle")}>
          {scheduleList.map((s) => (
            <View key={s.day} style={styles.scheduleRow}>
              <Text style={[styles.scheduleDay, { color: c.foreground }]}>{s.day}</Text>
              <Text style={[styles.scheduleHours, { color: c.mutedForeground }]}>
                {s.hours}
              </Text>
            </View>
          ))}
        </Section>

        <Section title={t("hospitals.reviewsTitle")}>
          {user && (
            <View style={[styles.reviewForm, { borderColor: c.border }]}>
              <Text style={[styles.subhead, { color: c.foreground }]}>{t("hospitals.leaveReview")}</Text>
              <View style={styles.starRow}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <TouchableOpacity key={n} onPress={() => setRating(n)} hitSlop={6}>
                    <Feather
                      name="star"
                      size={26}
                      color={n <= rating ? c.warning : c.border}
                      style={{ marginRight: 4 }}
                    />
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={[
                  styles.commentInput,
                  { borderColor: c.border, color: c.foreground, backgroundColor: c.background },
                ]}
                value={comment}
                onChangeText={setComment}
                placeholder={t("hospitals.commentPh")}
                placeholderTextColor={c.mutedForeground}
                multiline
              />
              <TouchableOpacity
                onPress={submitReview}
                disabled={submitting}
                style={[
                  styles.submitBtn,
                  { backgroundColor: submitting ? c.mutedForeground : c.primary },
                ]}
              >
                <Text style={[styles.submitBtnText, { color: c.primaryForeground }]}>
                  {submitting ? t("common.submitting") : t("hospitals.submitReview")}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          {reviews.length === 0 ? (
            <Text style={[styles.metaText, { color: c.mutedForeground }]}>
              {t("hospitals.noReviews")}
            </Text>
          ) : (
            reviews.map((r) => (
              <View key={r.id} style={[styles.reviewItem, { borderBottomColor: c.border }]}>
                <View style={styles.reviewHead}>
                  <Text style={[styles.reviewerName, { color: c.foreground }]} numberOfLines={1}>
                    {r.userName}
                  </Text>
                  <View style={styles.reviewStars}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Feather
                        key={i}
                        name="star"
                        size={12}
                        color={i < r.rating ? c.warning : c.border}
                      />
                    ))}
                  </View>
                </View>
                {r.comment && (
                  <Text style={[styles.reviewBody, { color: c.foreground }]}>{r.comment}</Text>
                )}
                <Text style={[styles.reviewDate, { color: c.mutedForeground }]}>
                  {new Date(r.createdAt).toLocaleDateString(i18n.language === "ar" ? "ar-EG" : "en-US")}
                </Text>
              </View>
            ))
          )}
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const c = useColors();
  return (
    <View style={[styles.section, { backgroundColor: c.card, borderColor: c.border }]}>
      <Text style={[styles.sectionTitle, { color: c.foreground }]}>{title}</Text>
      {children}
    </View>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
  primary,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const c = useColors();
  return (
    <TouchableOpacity
      style={[
        styles.actionBtn,
        primary
          ? { backgroundColor: c.primary }
          : { backgroundColor: c.muted, borderWidth: 1, borderColor: c.border },
      ]}
      onPress={onPress}
    >
      <Feather
        name={icon}
        size={14}
        color={primary ? c.primaryForeground : c.foreground}
      />
      <Text
        style={[
          styles.actionLabel,
          { color: primary ? c.primaryForeground : c.foreground },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  headerTitle: { flex: 1, textAlign: "center", fontSize: 16, fontFamily: "Inter_700Bold" },
  heroCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  name: { fontSize: 20, fontFamily: "Inter_700Bold" },
  openBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  openDot: { width: 6, height: 6, borderRadius: 3 },
  openText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  description: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19, marginTop: 4 },
  actionsRow: { flexDirection: "row", gap: 8 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  section: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold", marginBottom: 4 },
  bigStat: { fontSize: 22, fontFamily: "Inter_700Bold" },
  specialtyWrap: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  specialtyPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  specialtyText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  scheduleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  scheduleDay: { fontSize: 13, fontFamily: "Inter_500Medium" },
  scheduleHours: { fontSize: 13, fontFamily: "Inter_400Regular" },
  reviewForm: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 10 },
  subhead: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  starRow: { flexDirection: "row" },
  commentInput: {
    minHeight: 70,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlignVertical: "top",
  },
  submitBtn: { paddingVertical: 11, borderRadius: 10, alignItems: "center" },
  submitBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  reviewItem: { paddingVertical: 10, borderBottomWidth: 1, gap: 4 },
  reviewHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  reviewerName: { fontSize: 13, fontFamily: "Inter_600SemiBold", flex: 1 },
  reviewStars: { flexDirection: "row", gap: 1 },
  reviewBody: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  reviewDate: { fontSize: 11, fontFamily: "Inter_400Regular" },
  clinicRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  clinicName: { fontSize: 14, fontFamily: "Inter_700Bold" },
  clinicMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  bookBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  bookText: { fontSize: 12, fontFamily: "Inter_700Bold" },
});
