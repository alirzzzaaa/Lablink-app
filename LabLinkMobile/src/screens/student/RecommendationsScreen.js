import React, { useState } from "react";
import { View, Text, StyleSheet, FlatList, Alert } from "react-native";
import LabCard from "../../components/LabCard";
import InputField from "../../components/InputField";
import CustomButton from "../../components/CustomButton";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

export default function RecommendationsScreen({ navigation }) {
  const [technique, setTechnique] = useState("");
  const [labs, setLabs] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (technique.trim()) params.technique = technique.trim();
      const { data } = await api.get("/labs/recommended", { params });
      setLabs(data || []);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Top recommended labs</Text>
        <Text style={styles.sub}>Ranked by reliability score</Text>
        <InputField
          label="Technique (optional)"
          value={technique}
          onChangeText={setTechnique}
          placeholder="e.g. PCR"
        />
        <CustomButton title="Get Recommendations" onPress={load} loading={loading} />
      </View>

      <FlatList
        data={labs}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <Text style={styles.empty}>Tap the button to load top labs.</Text>
        }
        renderItem={({ item, index }) => (
          <View>
            <Text style={styles.rank}>#{index + 1}</Text>
            <LabCard
              lab={item}
              onPress={() => navigation.navigate("LabDetail", { labId: item.id, lab: item })}
            />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  header: { padding: 16, paddingBottom: 0 },
  title: { fontSize: 20, fontWeight: "800", color: COLORS.text },
  sub: { color: COLORS.subtext, marginBottom: 12, marginTop: 2 },
  empty: { textAlign: "center", color: COLORS.subtext, marginTop: 30 },
  rank: {
    fontWeight: "800",
    color: COLORS.mint,
    marginBottom: 4,
    marginLeft: 4,
  },
});
