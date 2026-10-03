import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator, RefreshControl, ScrollView } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import api from "../../services/api";
import { COLORS, labLocationLabel, statusLabel } from "../../utils/constants";

/** Web-safe map screen — list only (react-native-maps is not used on web). */
export default function TrackMapScreen({ route }) {
  const mode = route?.params?.mode || "labs";
  const bookingId = route?.params?.bookingId;
  const [labs, setLabs] = useState([]);
  const [track, setTrack] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadLabs = async () => {
    try {
      const { data } = await api.get("/labs/map");
      setLabs(Array.isArray(data) ? data : []);
    } catch (_) {
      try {
        const { data } = await api.get("/labs");
        setLabs(Array.isArray(data) ? data : []);
      } catch (__) {
        setLabs([]);
      }
    }
  };

  const loadTrack = async () => {
    if (!bookingId) return;
    try {
      const { data } = await api.get(`/bookings/${bookingId}/track`);
      setTrack(data);
    } catch (_) {}
  };

  const reload = async () => {
    if (mode === "labs") await loadLabs();
    else await loadTrack();
  };

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        setLoading(true);
        await reload();
        if (alive) setLoading(false);
      })();
      return () => {
        alive = false;
      };
    }, [mode, bookingId])
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await reload();
            setRefreshing(false);
          }}
          tintColor={COLORS.primary}
        />
      }
    >
      <Text style={styles.title}>
        {mode === "labs" ? "Labs near you" : "Delivery tracking"}
      </Text>
      <Text style={styles.sub}>
        {mode === "labs"
          ? "Locations are shown by area / address name (not GPS degrees)."
          : "Interactive map works in Expo Go on a phone. On web, details are listed below."}
      </Text>

      {mode === "labs"
        ? labs.length === 0
          ? <Text style={styles.sub}>No labs found.</Text>
          : labs.map((l) => (
              <View key={l.id} style={styles.card}>
                <Text style={styles.name}>{l.name}</Text>
                <Text style={styles.location}>{labLocationLabel(l)}</Text>
                {l.lab_type ? <Text style={styles.meta}>{l.lab_type}</Text> : null}
              </View>
            ))
        : track ? (
            <View style={styles.card}>
              <Text style={styles.name}>{statusLabel(track.status)}</Text>
              <Text style={styles.meta}>Lab: {track.lab_name}</Text>
              <Text style={styles.location}>
                Delivery: {track.delivery_address || "—"}
                {track.delivery_city ? `, ${track.delivery_city}` : ""}
              </Text>
              <Text style={styles.meta}>
                Rider: {track.rider_lat != null ? "On the way" : "Not dispatched yet"}
              </Text>
              {track.delivery_fee != null ? (
                <Text style={styles.fee}>Delivery fee: Rs {track.delivery_fee}</Text>
              ) : null}
            </View>
          ) : (
            <Text style={styles.sub}>No tracking data yet.</Text>
          )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  container: { padding: 20, paddingBottom: 40 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  title: { fontSize: 20, fontWeight: "800", color: COLORS.text },
  sub: { color: COLORS.subtext, marginTop: 8, marginBottom: 16, lineHeight: 19 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  name: { fontWeight: "800", color: COLORS.text, fontSize: 16 },
  location: { color: COLORS.primary, marginTop: 6, fontSize: 14, fontWeight: "700" },
  meta: { color: COLORS.subtext, marginTop: 4, fontSize: 13 },
  fee: { color: COLORS.primary, fontWeight: "700", marginTop: 8 },
});
