import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { COLORS } from "../utils/constants";
import { withScreenBackground } from "../components/withScreenBackground";
import { useTabScreenOptions } from "./tabOptions";

import StudentHomeScreen from "../screens/student/StudentHomeScreen";
import MyRequestsScreen from "../screens/student/MyRequestsScreen";
import CreateRequestScreen from "../screens/student/CreateRequestScreen";
import RequestDetailScreen from "../screens/student/RequestDetailScreen";
import MyBookingsScreen from "../screens/student/MyBookingsScreen";
import SearchLabsScreen from "../screens/student/SearchLabsScreen";
import StudentProfileScreen from "../screens/student/StudentProfileScreen";
import LabDetailScreen from "../screens/student/LabDetailScreen";
import BookingDetailScreen from "../screens/student/BookingDetailScreen";
import MyResultsScreen from "../screens/student/MyResultsScreen";
import TrackMapScreen from "../screens/shared/TrackMapScreen";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const STUDENT_ICONS = {
  Home: "home-outline",
  Requests: "document-text-outline",
  Bookings: "cube-outline",
  Search: "search-outline",
  Profile: "person-outline",
};

function StudentTabs() {
  const screenOptions = useTabScreenOptions(STUDENT_ICONS);
  return (
    <Tab.Navigator screenOptions={screenOptions} detachInactiveScreens>
      <Tab.Screen name="Home" component={withScreenBackground(StudentHomeScreen)} options={{ title: "LabLink" }} />
      <Tab.Screen
        name="Requests"
        component={withScreenBackground(MyRequestsScreen)}
        options={{ title: "My Requests" }}
      />
      <Tab.Screen
        name="Bookings"
        component={withScreenBackground(MyBookingsScreen)}
        options={{ title: "Track Orders" }}
      />
      <Tab.Screen
        name="Search"
        component={withScreenBackground(SearchLabsScreen)}
        options={{ title: "Browse Labs" }}
      />
      <Tab.Screen
        name="Profile"
        component={withScreenBackground(StudentProfileScreen)}
        options={{ title: "Profile" }}
      />
    </Tab.Navigator>
  );
}

export default function StudentNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        contentStyle: { backgroundColor: COLORS.background },
        animation: "slide_from_right",
        animationDuration: 280,
      }}
    >
      <Stack.Screen name="StudentTabs" component={StudentTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="CreateRequest"
        component={withScreenBackground(CreateRequestScreen)}
        options={{ title: "Request a Test", headerTintColor: COLORS.primary }}
      />
      <Stack.Screen
        name="RequestDetail"
        component={withScreenBackground(RequestDetailScreen)}
        options={{ title: "Bids & Offers", headerTintColor: COLORS.primary }}
      />
      <Stack.Screen
        name="LabDetail"
        component={withScreenBackground(LabDetailScreen)}
        options={{ title: "Lab Details", headerTintColor: COLORS.primary }}
      />
      <Stack.Screen
        name="BookingDetail"
        component={withScreenBackground(BookingDetailScreen)}
        options={{ title: "Track Order", headerTintColor: COLORS.primary }}
      />
      <Stack.Screen
        name="MyResults"
        component={withScreenBackground(MyResultsScreen)}
        options={{ title: "My Results", headerTintColor: COLORS.primary }}
      />
      <Stack.Screen
        name="TrackMap"
        component={withScreenBackground(TrackMapScreen)}
        options={{ title: "Live Map", headerTintColor: COLORS.primary }}
      />
    </Stack.Navigator>
  );
}
