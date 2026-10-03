import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
} from "react-native";
import LabCard from "../../components/LabCard";
import InputField from "../../components/InputField";
import CustomButton from "../../components/CustomButton";
import api from "../../services/api";
import { COLORS, LAB_TYPES, URGENCY } from "../../utils/constants";

const SORT_OPTIONS = [
  { key: "reliability", label: "Reliability" },
  { key: "price_asc", label: "Price ↑" },
  { key: "price_desc", label: "Price ↓" },
  { key: "days_asc", label: "Fastest" },
];

export default function SearchLabsScreen({ navigation }) {
  const [filters, setFilters] = useState({
    technique: "",
    city: "",
    max_price: "",
    max_days: "",
    lab_type: "",
    sort: "reliability",
  });
  const [labs, setLabs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [bookLab, setBookLab] = useState(null);
  const [booking, setBooking] = useState({ technique: "", urgency: "NORMAL", notes: "" });
  const [bookingLoading, setBookingLoading] = useState(false);

  const setFilter = (key) => (val) => setFilters((f) => ({ ...f, [key]: val }));

  const search = async () => {
    setLoading(true);
    setSearched(true);
    try {
      const params = {};
      if (filters.technique.trim()) params.technique = filters.technique.trim();
      if (filters.city.trim()) params.city = filters.city.trim();
      if (filters.max_price) params.max_price = Number(filters.max_price);
      if (filters.max_days) params.max_days = Number(filters.max_days);
      if (filters.lab_type) params.lab_type = filters.lab_type;
      if (filters.sort) params.sort = filters.sort;
      const { data } = await api.get("/labs", { params });
      setLabs(data || []);
    } catch (e) {
      Alert.alert("Search failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  const openBook = (lab) => {
    const techs = (lab.techniques || "").split(",").map((t) => t.trim()).filter(Boolean);
    setBookLab(lab);
    setBooking({
      technique: techs[0] || filters.technique || "",
      urgency: URGENCY.NORMAL,
      notes: "",
    });
  };

  const submitBooking = async () => {
    if (!booking.technique.trim()) {
      Alert.alert("Required", "Please enter a technique.");
      return;
    }
    setBookingLoading(true);
    try {
      await api.post("/student/bookings", {
        lab_id: bookLab.id,
        technique: booking.technique.trim(),
        urgency: booking.urgency,
        notes: booking.notes || null,
      });
      setBookLab(null);
      Alert.alert("Booked", "Your booking request was submitted.", [
        { text: "View bookings", onPress: () => navigation.navigate("Bookings") },
        { text: "OK" },
      ]);
    } catch (e) {
      Alert.alert("Booking failed", e.message);
    } finally {
      setBookingLoading(false);
    }
  };

  const techs = bookLab
    ? (bookLab.techniques || "").split(",").map((t) => t.trim()).filter(Boolean)
    : [];

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.filters} keyboardShouldPersistTaps="handled">
        <CustomButton
          title="Open labs map"
          outline
          onPress={() => navigation.navigate("TrackMap", { mode: "labs" })}
        />
        <InputField
          label="Technique"
          value={filters.technique}
          onChangeText={setFilter("technique")}
          placeholder="e.g. PCR, HPLC"
        />
        <InputField
          label="City"
          value={filters.city}
          onChangeText={setFilter("city")}
          placeholder="e.g. Islamabad"
        />
        <View style={styles.row2}>
          <InputField
            style={{ flex: 1 }}
            label="Max price"
            value={filters.max_price}
            onChangeText={setFilter("max_price")}
            placeholder="Rs"
            keyboardType="numeric"
          />
          <InputField
            style={{ flex: 1, marginLeft: 10 }}
            label="Max days"
            value={filters.max_days}
            onChangeText={setFilter("max_days")}
            placeholder="Days"
            keyboardType="numeric"
          />
        </View>

        <Text style={styles.label}>Lab type</Text>
        <View style={styles.chips}>
          <TouchableOpacity
            style={[styles.chip, !filters.lab_type && styles.chipActive]}
            onPress={() => setFilter("lab_type")("")}
          >
            <Text style={[styles.chipText, !filters.lab_type && styles.chipTextActive]}>All</Text>
          </TouchableOpacity>
          {LAB_TYPES.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.chip, filters.lab_type === t && styles.chipActive]}
              onPress={() => setFilter("lab_type")(t)}
            >
              <Text style={[styles.chipText, filters.lab_type === t && styles.chipTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Sort by</Text>
        <View style={styles.chips}>
          {SORT_OPTIONS.map((o) => (
            <TouchableOpacity
              key={o.key}
              style={[styles.chip, filters.sort === o.key && styles.chipActive]}
              onPress={() => setFilter("sort")(o.key)}
            >
              <Text style={[styles.chipText, filters.sort === o.key && styles.chipTextActive]}>
                {o.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <CustomButton title={loading ? "Searching…" : "Search Labs"} onPress={search} loading={loading} />
      </ScrollView>

      <FlatList
        data={labs}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16, paddingTop: 0 }}
        ListEmptyComponent={
          searched && !loading ? (
            <Text style={styles.empty}>No labs match your filters.</Text>
          ) : null
        }
        renderItem={({ item }) => (
          <LabCard
            lab={item}
            onPress={() =>
              navigation.navigate("LabDetail", { labId: item.id, lab: item, onBook: () => openBook(item) })
            }
          />
        )}
        ListHeaderComponent={
          labs.length > 0 ? (
            <View style={styles.resultHead}>
              <Text style={styles.resultCount}>{labs.length} labs found</Text>
              <TouchableOpacity onPress={() => labs[0] && openBook(labs[0])}>
                <Text style={styles.bookHint}>Tap a lab for details</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
      />

      <Modal visible={!!bookLab} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Book {bookLab?.name}</Text>
            {techs.length > 0 ? (
              <View style={styles.chips}>
                {techs.map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chip, booking.technique === t && styles.chipActive]}
                    onPress={() => setBooking((b) => ({ ...b, technique: t }))}
                  >
                    <Text style={[styles.chipText, booking.technique === t && styles.chipTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <InputField
                label="Technique"
                value={booking.technique}
                onChangeText={(v) => setBooking((b) => ({ ...b, technique: v }))}
              />
            )}

            <Text style={styles.label}>Urgency</Text>
            <View style={styles.chips}>
              {Object.values(URGENCY).map((u) => (
                <TouchableOpacity
                  key={u}
                  style={[styles.chip, booking.urgency === u && styles.chipActive]}
                  onPress={() => setBooking((b) => ({ ...b, urgency: u }))}
                >
                  <Text style={[styles.chipText, booking.urgency === u && styles.chipTextActive]}>{u}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <InputField
              label="Notes (optional)"
              value={booking.notes}
              onChangeText={(v) => setBooking((b) => ({ ...b, notes: v }))}
              placeholder="Sample details, preferred date…"
              multiline
            />

            <CustomButton title="Confirm Booking" onPress={submitBooking} loading={bookingLoading} />
            <CustomButton title="Cancel" variant="ghost" onPress={() => setBookLab(null)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  filters: { padding: 16, paddingBottom: 8 },
  row2: { flexDirection: "row" },
  label: { fontSize: 13, fontWeight: "600", color: COLORS.text, marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  chipText: { fontSize: 12, color: COLORS.subtext, fontWeight: "600" },
  chipTextActive: { color: COLORS.primary },
  empty: { textAlign: "center", color: COLORS.subtext, marginTop: 24 },
  resultHead: { marginBottom: 8 },
  resultCount: { fontWeight: "800", color: COLORS.text },
  bookHint: { color: COLORS.subtext, fontSize: 12, marginTop: 2 },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: COLORS.text, marginBottom: 12 },
});
