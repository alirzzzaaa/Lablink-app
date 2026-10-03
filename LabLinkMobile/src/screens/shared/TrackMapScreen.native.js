import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";
import { useFocusEffect } from "@react-navigation/native";
import api from "../../services/api";
import { COLORS, labLocationLabel, statusLabel } from "../../utils/constants";

const DEFAULT_REGION = {
  latitude: 33.6844,
  longitude: 73.0479,
  latitudeDelta: 0.35,
  longitudeDelta: 0.35,
};

export default function TrackMapScreen({ route }) {
  const mode = route?.params?.mode || "labs";
  const bookingId = route?.params?.bookingId;
  const [labs, setLabs] = useState([]);
  const [track, setTrack] = useState(null);
  const [loading, setLoading] = useState(true);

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

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        setLoading(true);
        if (mode === "labs") await loadLabs();
        else await loadTrack();
        if (alive) setLoading(false);
      })();
      return () => {
        alive = false;
      };
    }, [mode, bookingId])
  );

  useEffect(() => {
    if (mode !== "delivery" || !bookingId) return undefined;
    const id = setInterval(loadTrack, 8000);
    return () => clearInterval(id);
  }, [mode, bookingId]);

  const region = useMemo(() => {
    if (mode === "delivery" && track) {
      const lat = track.rider_lat ?? track.lab_lat ?? track.student_lat ?? DEFAULT_REGION.latitude;
      const lng = track.rider_lng ?? track.lab_lng ?? track.student_lng ?? DEFAULT_REGION.longitude;
      return { latitude: lat, longitude: lng, latitudeDelta: 0.12, longitudeDelta: 0.12 };
    }
    const withCoords = labs.filter((l) => l.latitude != null && l.longitude != null);
    if (withCoords.length === 1) {
      return {
        latitude: withCoords[0].latitude,
        longitude: withCoords[0].longitude,
        latitudeDelta: 0.2,
        longitudeDelta: 0.2,
      };
    }
    return DEFAULT_REGION;
  }, [mode, track, labs]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <MapView style={styles.map} provider={PROVIDER_DEFAULT} initialRegion={region}>
        {mode === "labs"
          ? labs
              .filter((l) => l.latitude != null && l.longitude != null)
              .map((l) => (
                <Marker
                  key={l.id}
                  coordinate={{ latitude: Number(l.latitude), longitude: Number(l.longitude) }}
                  title={l.name}
                  description={labLocationLabel(l)}
                  pinColor={COLORS.primary}
                />
              ))
          : null}

        {mode === "delivery" && track?.lab_lat != null ? (
          <Marker
            coordinate={{ latitude: Number(track.lab_lat), longitude: Number(track.lab_lng) }}
            title={track.lab_name || "Lab"}
            description="Laboratory"
            pinColor={COLORS.primary}
          />
        ) : null}

        {mode === "delivery" && track?.student_lat != null ? (
          <Marker
            coordinate={{
              latitude: Number(track.student_lat),
              longitude: Number(track.student_lng),
            }}
            title="Delivery address"
            description={track.delivery_address || "You"}
            pinColor={COLORS.mint}
          />
        ) : null}

        {mode === "delivery" && track?.rider_lat != null ? (
          <Marker
            coordinate={{
              latitude: Number(track.rider_lat),
              longitude: Number(track.rider_lng),
            }}
            title="Rider"
            description="Report on the way"
            pinColor="#D69E2E"
          />
        ) : null}
      </MapView>

      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>
          {mode === "labs"
            ? `${labs.length} labs nearby`
            : track
              ? statusLabel(track.status)
              : "Tracking"}
        </Text>
        {mode === "delivery" && track ? (
          <Text style={styles.bannerSub}>
            {track.delivery_fee != null
              ? `Delivery fee Rs ${track.delivery_fee} · ${track.delivery_address || ""}${
                  track.delivery_city ? `, ${track.delivery_city}` : ""
                }`
              : track.lab_name}
          </Text>
        ) : (
          <Text style={styles.bannerSub}>
            Tap a pin to see lab name and area (place names, not GPS degrees)
          </Text>
        )}
        {mode === "labs" && labs.length > 0 ? (
          <View style={styles.labList}>
            {labs.slice(0, 4).map((l) => (
              <Text key={l.id} style={styles.labListItem} numberOfLines={1}>
                {l.name} — {labLocationLabel(l)}
              </Text>
            ))}
            {labs.length > 4 ? (
              <Text style={styles.labListMore}>+{labs.length - 4} more</Text>
            ) : null}
          </View>
        ) : null}
        {mode === "delivery" ? (
          <TouchableOpacity style={styles.refreshBtn} onPress={loadTrack}>
            <Text style={styles.refreshText}>Refresh location</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: 'transparent' },
  map: { flex: 1 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: 'transparent',
  },
  banner: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 28,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 4,
  },
  bannerTitle: { fontWeight: "800", color: COLORS.text, fontSize: 16 },
  bannerSub: { color: COLORS.subtext, marginTop: 4, fontSize: 13 },
  labList: { marginTop: 10, gap: 4 },
  labListItem: { color: COLORS.text, fontSize: 12, fontWeight: "600" },
  labListMore: { color: COLORS.primary, fontSize: 12, fontWeight: "700", marginTop: 2 },
  refreshBtn: {
    marginTop: 10,
    alignSelf: "flex-start",
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  refreshText: { color: COLORS.primary, fontWeight: "700", fontSize: 13 },
});
