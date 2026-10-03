import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TextInput,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import StatusTimeline from "../../components/StatusTimeline";
import CustomButton from "../../components/CustomButton";
import InputField from "../../components/InputField";
import api from "../../services/api";
import {
  alertResultError,
  downloadBookingResult,
  viewBookingResult,
} from "../../services/resultFiles";
import { COLORS, statusLabel } from "../../utils/constants";

export default function BookingDetailScreen({ route, navigation }) {
  const initial = route.params?.booking;
  const [booking, setBooking] = useState(initial);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [quote, setQuote] = useState(null);
  const [resultBusy, setResultBusy] = useState(null);

  const bookingId = booking?.id || initial?.id;

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        if (!bookingId) return;
        try {
          const { data } = await api.get(`/bookings/${bookingId}`);
          if (alive && data) setBooking(data);
        } catch (_) {
          // Keep showing the booking passed from the list if refresh fails
        }
      })();
      const id = setInterval(async () => {
        try {
          const { data } = await api.get(`/bookings/${bookingId}`);
          if (alive && data) setBooking(data);
        } catch (_) {}
      }, 12000);
      return () => {
        alive = false;
        clearInterval(id);
      };
    }, [bookingId])
  );

  if (!booking) {
    return (
      <View style={styles.center}>
        <Text>Booking not found</Text>
      </View>
    );
  }

  const canCancel = booking.status === "REQUESTED" || booking.status === "CONFIRMED";
  const canReview = booking.status === "COMPLETED";
  const canRequestDelivery =
    !booking.delivery_requested &&
    ["CONFIRMED", "SAMPLE_RECEIVED", "TESTING", "REPORT_READY"].includes(booking.status);
  const hasResult = !!booking.result_file_url;
  const canTrack =
    booking.status === "OUT_FOR_DELIVERY" ||
    (booking.delivery_requested && booking.rider_lat != null);

  const cancel = () => {
    Alert.alert("Cancel booking?", "This cannot be undone.", [
      { text: "No", style: "cancel" },
      {
        text: "Yes, cancel",
        style: "destructive",
        onPress: async () => {
          setLoading(true);
          try {
            await api.delete(`/bookings/${booking.id}`);
            setBooking({ ...booking, status: "CANCELLED" });
            Alert.alert("Cancelled", "Booking was cancelled.");
          } catch (e) {
            Alert.alert("Error", e.message);
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  const submitReview = async () => {
    const value = Number(rating);
    if (!value || value < 1 || value > 5) {
      Alert.alert("Invalid rating", "Choose a rating from 1 to 5 stars.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/reviews", {
        booking_id: booking.id,
        rating: value,
        comment: comment.trim() || null,
      });
      setReviewed(true);
      Alert.alert("Thanks!", "Your feedback helps other students choose labs.");
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  const checkQuote = async () => {
    if (!city.trim()) {
      Alert.alert("City required", "Enter your delivery city for a fee estimate.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get(`/student/bookings/${booking.id}/delivery-quote`, {
        params: { city: city.trim() },
      });
      setQuote(data);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  const requestDelivery = async () => {
    if (!address.trim() || !city.trim()) {
      Alert.alert("Required", "Enter delivery address and city.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post(`/student/bookings/${booking.id}/delivery`, {
        delivery_address: address.trim(),
        delivery_city: city.trim(),
      });
      setBooking(data);
      Alert.alert(
        "Delivery requested",
        `Fee for ${data.delivery_city}: Rs ${data.delivery_fee}. Lab will dispatch the original report.`
      );
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  const openResult = async (action = "view") => {
    setResultBusy(action);
    try {
      if (action === "download") await downloadBookingResult(booking);
      else await viewBookingResult(booking);
    } catch (e) {
      alertResultError(e);
    } finally {
      setResultBusy(null);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            try {
              const { data } = await api.get(`/bookings/${bookingId}`);
              if (data) setBooking(data);
            } catch (_) {}
            setRefreshing(false);
          }}
          tintColor={COLORS.primary}
        />
      }
    >
      <Text style={styles.title}>{booking.lab_name || `Lab #${booking.lab_id}`}</Text>
      <Text style={styles.sub}>
        {booking.technique} · {booking.urgency}
      </Text>
      {booking.test_price != null ? (
        <Text style={styles.price}>Test fee: Rs {booking.test_price}</Text>
      ) : null}
      {booking.notes ? <Text style={styles.notes}>Notes: {booking.notes}</Text> : null}

      <Text style={styles.section}>Order progress</Text>
      <View style={styles.card}>
        <Text style={styles.live}>Live status: {statusLabel(booking.status)}</Text>
        <StatusTimeline status={booking.status} />
      </View>

      <CustomButton
        title="Open labs map"
        outline
        onPress={() => navigation.navigate("TrackMap", { mode: "labs" })}
      />

      {hasResult ? (
        <View style={styles.card}>
          <Text style={styles.sectionInline}>Digital result ready</Text>
          <Text style={styles.sub}>
            File: {booking.result_file_name || "Lab report"}
          </Text>
          <Text style={styles.hint}>
            Your lab saved this report. Open it to review, or download a copy to your device.
          </Text>
          <View style={styles.resultActions}>
            <TouchableOpacity
              style={[styles.resultBtn, styles.resultView]}
              onPress={() => openResult("view")}
              disabled={!!resultBusy}
            >
              {resultBusy === "view" ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.resultBtnText}>View / review</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.resultBtn, styles.resultDl]}
              onPress={() => openResult("download")}
              disabled={!!resultBusy}
            >
              {resultBusy === "download" ? (
                <ActivityIndicator color={COLORS.primary} />
              ) : (
                <Text style={styles.resultDlText}>
                  {Platform.OS === "web" ? "Download" : "Save / share"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
          <CustomButton
            title="All my results"
            variant="ghost"
            onPress={() => navigation.navigate("MyResults")}
          />
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.sectionInline}>Digital result</Text>
          <Text style={styles.hint}>
            Waiting for the lab to choose a file and tap Save result. It will appear here for view
            and download.
          </Text>
        </View>
      )}

      {booking.delivery_requested ? (
        <View style={styles.card}>
          <Text style={styles.sectionInline}>Physical delivery</Text>
          <Text style={styles.sub}>
            {booking.delivery_address}, {booking.delivery_city}
          </Text>
          <Text style={styles.price}>Delivery fee: Rs {booking.delivery_fee}</Text>
          <Text style={styles.sub}>
            Delivery status: {statusLabel(booking.delivery_status || "REQUESTED")}
          </Text>
          {(canTrack || booking.status === "OUT_FOR_DELIVERY" || booking.delivery_requested) && (
            <CustomButton
              title="Track rider on map"
              onPress={() =>
                navigation.navigate("TrackMap", { mode: "delivery", bookingId: booking.id })
              }
            />
          )}
        </View>
      ) : canRequestDelivery ? (
        <View style={styles.card}>
          <Text style={styles.sectionInline}>Want the original report delivered?</Text>
          <Text style={styles.hint}>
            Fee varies by city / distance (same city cheaper than out of town).
          </Text>
          <InputField
            label="Delivery address"
            value={address}
            onChangeText={setAddress}
            placeholder="House / street"
          />
          <InputField
            label="City"
            value={city}
            onChangeText={(v) => {
              setCity(v);
              setQuote(null);
            }}
            placeholder="e.g. Lahore"
          />
          {quote ? (
            <Text style={styles.quote}>{quote.message}</Text>
          ) : null}
          <CustomButton title="Estimate delivery fee" outline onPress={checkQuote} loading={loading} />
          <CustomButton title="Request delivery" onPress={requestDelivery} loading={loading} />
        </View>
      ) : null}

      {canCancel ? (
        <CustomButton title="Cancel Booking" variant="danger" outline onPress={cancel} loading={loading} />
      ) : null}

      {canReview && !reviewed ? (
        <View style={styles.card}>
          <Text style={styles.sectionInline}>Rate this lab</Text>
          <Text style={styles.hint}>Tap a star (1–5)</Text>
          <View style={styles.starRow}>
            {[1, 2, 3, 4, 5].map((n) => (
              <TouchableOpacity key={n} onPress={() => setRating(n)} style={styles.starBtn}>
                <Text style={[styles.star, n <= rating && styles.starOn]}>
                  {n <= rating ? "★" : "☆"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.sub}>Comment (optional)</Text>
          <TextInput
            style={[styles.input, { height: 80 }]}
            value={comment}
            onChangeText={setComment}
            multiline
            placeholder="How was the experience?"
            placeholderTextColor={COLORS.subtext}
          />
          <CustomButton title="Submit feedback" onPress={submitReview} loading={loading} variant="mint" />
        </View>
      ) : null}
      {canReview && reviewed ? (
        <View style={styles.card}>
          <Text style={styles.sectionInline}>Feedback submitted</Text>
          <Text style={styles.sub}>Thank you for rating this lab.</Text>
        </View>
      ) : null}

      <CustomButton title="Back" variant="ghost" onPress={() => navigation.goBack()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  container: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "800", color: COLORS.text },
  sub: { color: COLORS.subtext, marginTop: 4, marginBottom: 4 },
  price: { color: COLORS.primary, fontWeight: "700", marginTop: 4 },
  notes: { color: COLORS.text, marginTop: 8, fontSize: 13 },
  section: { fontSize: 16, fontWeight: "800", color: COLORS.text, marginTop: 18, marginBottom: 8 },
  sectionInline: { fontSize: 16, fontWeight: "800", color: COLORS.text, marginBottom: 6 },
  live: { fontWeight: "700", color: COLORS.mint, marginBottom: 8 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    marginVertical: 8,
    color: COLORS.text,
    backgroundColor: COLORS.white,
  },
  hint: { color: COLORS.subtext, fontSize: 13, marginVertical: 8 },
  quote: { color: COLORS.success, fontWeight: "700", marginVertical: 8 },
  starRow: { flexDirection: "row", gap: 6, marginVertical: 8 },
  starBtn: { padding: 4 },
  star: { fontSize: 28, color: COLORS.border },
  starOn: { color: "#D97706" },
  resultActions: { flexDirection: "row", gap: 10, marginTop: 12 },
  resultBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  resultView: { backgroundColor: COLORS.mint },
  resultDl: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  resultBtnText: { color: COLORS.white, fontWeight: "800" },
  resultDlText: { color: COLORS.primary, fontWeight: "800" },
});
