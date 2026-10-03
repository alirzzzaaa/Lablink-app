import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  TextInput,
  FlatList,
} from "react-native";
import InputField from "../../components/InputField";
import CustomButton from "../../components/CustomButton";
import api from "../../services/api";
import { COLORS, URGENCY } from "../../utils/constants";
import {
  URGENCY_HINTS,
  enrichTechnique,
  findTechniqueById,
  listCategories,
  searchTechniques,
  techniquesInCategory,
} from "../../utils/techniqueCatalog";

const URGENCY_LABELS = {
  NORMAL: "Normal — standard time",
  PRIORITY: "Priority — faster (+35%)",
  URGENT: "Urgent — rush / ~1 day (+75%)",
};

export default function CreateRequestScreen({ navigation }) {
  const [form, setForm] = useState({
    technique: "",
    city: "",
    urgency: "NORMAL",
    notes: "",
  });
  const [selected, setSelected] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState(null);
  const [loading, setLoading] = useState(false);

  const categories = useMemo(() => listCategories(), []);

  const listData = useMemo(() => {
    if (search.trim()) {
      return searchTechniques(search, form.urgency, 80);
    }
    if (activeCategory) {
      return techniquesInCategory(activeCategory, form.urgency);
    }
    return [];
  }, [search, activeCategory, form.urgency]);

  const setUrgency = (urgency) => {
    setForm((f) => ({ ...f, urgency }));
    if (selected?.id) {
      const fresh = findTechniqueById(selected.id, urgency);
      if (fresh) {
        setSelected(fresh);
        setForm((f) => ({ ...f, technique: fresh.name, urgency }));
      }
    }
  };

  const pickTechnique = (item) => {
    const enriched = enrichTechnique(item, form.urgency);
    setSelected(enriched);
    setForm((f) => ({ ...f, technique: enriched.name }));
    setDrawerOpen(false);
    setSearch("");
    setActiveCategory(null);
  };

  const openDrawer = () => {
    setSearch("");
    setActiveCategory(null);
    setDrawerOpen(true);
  };

  const submit = async () => {
    if (!form.technique.trim()) {
      Alert.alert("Required", "Select a technique / test from the list.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/student/requests", {
        technique: form.technique.trim(),
        city: form.city.trim() || null,
        urgency: form.urgency,
        budget_max: null,
        notes: form.notes.trim() || null,
      });
      const title = "Waiting for lab bids";
      const message =
        "Your request is posted. Please wait while certified labs place their bids. You will see offers under My Requests when labs bid.";
      const goDetail = () => navigation.replace("RequestDetail", { requestId: data.id });
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.alert(`${title}\n\n${message}`);
        goDetail();
      } else {
        Alert.alert(title, message, [
          { text: "View request", onPress: goDetail },
          {
            text: "OK",
            onPress: () => navigation.navigate("StudentTabs", { screen: "Requests" }),
          },
        ]);
      }
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  const estimated = selected?.estimated_price;
  const minBase = selected?.min_price;

  const renderTest = ({ item }) => (
    <TouchableOpacity
      style={[styles.techRow, selected?.id === item.id && styles.techRowActive]}
      onPress={() => pickTechnique(item)}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.techName}>{item.name}</Text>
        <Text style={styles.techDesc} numberOfLines={2}>
          {item.description || item.category}
        </Text>
      </View>
      <View style={styles.techPriceWrap}>
        <Text style={styles.techPrice}>
          Rs {item.estimated_price?.toLocaleString?.() ?? item.estimated_price}
        </Text>
        <Text style={styles.techMin}>min {item.min_price}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Request a test</Text>
          <Text style={styles.heroSub}>
            Pick a category, then a test. Labs will bid with price and turnaround.
          </Text>
        </View>

        <Text style={styles.label}>Technique / test *</Text>
        <TouchableOpacity style={styles.selector} onPress={openDrawer} activeOpacity={0.85}>
          <View style={{ flex: 1 }}>
            <Text style={form.technique ? styles.selectorValue : styles.selectorPlaceholder}>
              {form.technique || "Tap to browse tests by category…"}
            </Text>
            {selected ? (
              <Text style={styles.selectorHint}>
                {selected.category} · usually {selected.typical_days} days
              </Text>
            ) : null}
          </View>
          <Text style={styles.chevron}>▼</Text>
        </TouchableOpacity>

        {selected ? (
          <View style={styles.priceCard}>
            <Text style={styles.priceTitle}>Price guide for {selected.name}</Text>
            <View style={styles.priceRow}>
              <View style={styles.priceBlock}>
                <Text style={styles.priceLabel}>Minimum (Normal)</Text>
                <Text style={styles.priceMin}>
                  Rs {minBase?.toLocaleString?.() ?? minBase}
                </Text>
              </View>
              <View style={styles.priceBlock}>
                <Text style={styles.priceLabel}>For {form.urgency}</Text>
                <Text style={styles.priceEst}>
                  Rs {estimated?.toLocaleString?.() ?? estimated}
                </Text>
              </View>
            </View>
            <Text style={styles.priceNote}>
              {URGENCY_HINTS[form.urgency] || URGENCY_LABELS[form.urgency]}
            </Text>
          </View>
        ) : null}

        <Text style={styles.label}>Urgency (affects price)</Text>
        <View style={styles.urgencyCol}>
          {Object.values(URGENCY).map((u) => (
            <TouchableOpacity
              key={u}
              style={[styles.urgencyBtn, form.urgency === u && styles.urgencyBtnActive]}
              onPress={() => setUrgency(u)}
            >
              <Text
                style={[styles.urgencyTitle, form.urgency === u && styles.urgencyTitleActive]}
              >
                {u}
              </Text>
              <Text style={styles.urgencySub}>{URGENCY_LABELS[u]}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <InputField
          label="Preferred city"
          value={form.city}
          onChangeText={(v) => setForm((f) => ({ ...f, city: v }))}
          placeholder="e.g. Islamabad"
        />
        <InputField
          label="Notes"
          value={form.notes}
          onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))}
          placeholder="Sample type, quantity, deadline…"
          multiline
        />

        <CustomButton title="Post request — invite bids" onPress={submit} loading={loading} />
      </ScrollView>

      <Modal
        visible={drawerOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.drawer}>
            <View style={styles.drawerHandle} />
            <Text style={styles.drawerTitle}>
              {activeCategory
                ? activeCategory
                : search.trim()
                ? "Search results"
                : "Browse by category"}
            </Text>
            <Text style={styles.drawerSub}>
              {activeCategory || search.trim()
                ? "Tap a test to select it"
                : "Choose a category first (fast) · or search below"}
            </Text>

            <TextInput
              style={styles.search}
              placeholder="Search tests (optional)…"
              placeholderTextColor={COLORS.subtext}
              value={search}
              onChangeText={(v) => {
                setSearch(v);
                if (v.trim()) setActiveCategory(null);
              }}
            />

            {activeCategory && !search.trim() ? (
              <TouchableOpacity
                onPress={() => setActiveCategory(null)}
                style={styles.backRow}
              >
                <Text style={styles.backText}>← All categories</Text>
              </TouchableOpacity>
            ) : null}

            {!search.trim() && !activeCategory ? (
              <FlatList
                data={categories}
                keyExtractor={(item) => item.name}
                style={styles.list}
                keyboardShouldPersistTaps="handled"
                initialNumToRender={12}
                windowSize={8}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.catRow}
                    onPress={() => setActiveCategory(item.name)}
                  >
                    <Text style={styles.catName}>{item.name}</Text>
                    <Text style={styles.catCount}>{item.count}</Text>
                  </TouchableOpacity>
                )}
              />
            ) : (
              <FlatList
                data={listData}
                keyExtractor={(item) => item.id}
                style={styles.list}
                keyboardShouldPersistTaps="handled"
                initialNumToRender={16}
                maxToRenderPerBatch={20}
                windowSize={8}
                removeClippedSubviews
                ListEmptyComponent={
                  <Text style={styles.empty}>
                    {search.trim()
                      ? "No tests match that search."
                      : "No tests in this category."}
                  </Text>
                }
                ListFooterComponent={
                  search.trim() && listData.length >= 80 ? (
                    <Text style={styles.capHint}>Showing top 80 matches — refine search.</Text>
                  ) : null
                }
                renderItem={renderTest}
              />
            )}

            <CustomButton title="Close" variant="ghost" onPress={() => setDrawerOpen(false)} />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  container: { padding: 20, paddingBottom: 40 },
  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    padding: 18,
    marginBottom: 18,
  },
  heroTitle: { color: COLORS.white, fontSize: 22, fontWeight: "800" },
  heroSub: { color: "rgba(255,255,255,0.9)", marginTop: 8, fontSize: 13, lineHeight: 19 },
  label: { fontSize: 13, fontWeight: "600", color: COLORS.text, marginBottom: 8 },
  selector: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 14,
  },
  selectorValue: { fontSize: 15, color: COLORS.text, fontWeight: "700" },
  selectorPlaceholder: { fontSize: 15, color: COLORS.subtext },
  selectorHint: { fontSize: 12, color: COLORS.subtext, marginTop: 3 },
  chevron: { color: COLORS.primary, fontSize: 12, fontWeight: "800", marginLeft: 8 },
  priceCard: {
    backgroundColor: COLORS.mintSoft,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#B2F5EA",
  },
  priceTitle: { fontWeight: "800", color: COLORS.text, marginBottom: 10 },
  priceRow: { flexDirection: "row", gap: 12 },
  priceBlock: { flex: 1 },
  priceLabel: { fontSize: 11, color: COLORS.subtext, fontWeight: "600" },
  priceMin: { fontSize: 18, fontWeight: "800", color: COLORS.text, marginTop: 2 },
  priceEst: { fontSize: 20, fontWeight: "800", color: COLORS.mint, marginTop: 2 },
  priceNote: { fontSize: 12, color: COLORS.subtext, marginTop: 10, lineHeight: 17 },
  urgencyCol: { gap: 8, marginBottom: 14 },
  urgencyBtn: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  urgencyBtnActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  urgencyTitle: { fontWeight: "800", color: COLORS.subtext },
  urgencyTitleActive: { color: COLORS.primary },
  urgencySub: { fontSize: 12, color: COLORS.subtext, marginTop: 2 },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "flex-end",
  },
  drawer: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    paddingBottom: 28,
    maxHeight: "92%",
  },
  drawerHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    marginBottom: 12,
  },
  drawerTitle: { fontSize: 18, fontWeight: "800", color: COLORS.text },
  drawerSub: { color: COLORS.subtext, marginBottom: 12, marginTop: 4, fontSize: 13 },
  search: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
    color: COLORS.text,
    backgroundColor: COLORS.card,
  },
  list: { maxHeight: 460 },
  empty: { textAlign: "center", color: COLORS.subtext, padding: 24 },
  capHint: { textAlign: "center", color: COLORS.subtext, padding: 12, fontSize: 12 },
  backRow: { marginBottom: 8 },
  backText: { color: COLORS.primary, fontWeight: "700", fontSize: 13 },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  catName: { fontWeight: "700", color: COLORS.text, fontSize: 15, flex: 1 },
  catCount: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  techRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  techRowActive: { backgroundColor: COLORS.primarySoft },
  techName: { fontWeight: "800", color: COLORS.text, fontSize: 15 },
  techDesc: { color: COLORS.subtext, fontSize: 12, marginTop: 2 },
  techPriceWrap: { alignItems: "flex-end", marginLeft: 10 },
  techPrice: { fontWeight: "800", color: COLORS.mint, fontSize: 14 },
  techMin: { fontSize: 10, color: COLORS.subtext, marginTop: 2 },
});
