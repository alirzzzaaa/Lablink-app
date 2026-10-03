import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { COLORS } from "../utils/constants";
import { withScreenBackground } from "../components/withScreenBackground";
import { useTabScreenOptions } from "./tabOptions";

import LabHomeScreen from "../screens/lab/LabHomeScreen";
import LabBookingsScreen from "../screens/lab/LabBookingsScreen";
import LabProfileScreen from "../screens/lab/LabProfileScreen";
import LabRegisterScreen from "../screens/lab/LabRegisterScreen";
import OpenRequestsScreen from "../screens/lab/OpenRequestsScreen";
import SubmitBidScreen from "../screens/lab/SubmitBidScreen";
import MyBidsScreen from "../screens/lab/MyBidsScreen";
import LabBookingManageScreen from "../screens/lab/LabBookingManageScreen";
import LabReviewsScreen from "../screens/lab/LabReviewsScreen";
import TrackMapScreen from "../screens/shared/TrackMapScreen";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const LAB_ICONS = {
  LabHome: "home-outline",
  OpenRequests: "pricetag-outline",
  LabBookings: "cube-outline",
  MyBids: "star-outline",
  LabProfile: "person-outline",
};

function LabTabs() {
  const screenOptions = useTabScreenOptions(LAB_ICONS);
  return (
    <Tab.Navigator screenOptions={screenOptions} detachInactiveScreens>
      <Tab.Screen
        name="LabHome"
        component={withScreenBackground(LabHomeScreen)}
        options={{ title: "LabLink Lab", tabBarLabel: "Home" }}
      />
      <Tab.Screen
        name="OpenRequests"
        component={withScreenBackground(OpenRequestsScreen)}
        options={{ title: "Open Requests", tabBarLabel: "Bid" }}
      />
      <Tab.Screen
        name="LabBookings"
        component={withScreenBackground(LabBookingsScreen)}
        options={{ title: "Bookings", tabBarLabel: "Bookings" }}
      />
      <Tab.Screen
        name="MyBids"
        component={withScreenBackground(MyBidsScreen)}
        options={{ title: "My Bids", tabBarLabel: "My Bids" }}
      />
      <Tab.Screen
        name="LabProfile"
        component={withScreenBackground(LabProfileScreen)}
        options={{ title: "Lab Profile", tabBarLabel: "Profile" }}
      />
    </Tab.Navigator>
  );
}

export default function LabNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        contentStyle: { backgroundColor: COLORS.background },
        animation: "slide_from_right",
        animationDuration: 280,
      }}
    >
      <Stack.Screen name="LabTabs" component={LabTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="LabRegister"
        component={withScreenBackground(LabRegisterScreen)}
        options={{ title: "Register Lab", headerTintColor: COLORS.primary }}
      />
      <Stack.Screen
        name="SubmitBid"
        component={withScreenBackground(SubmitBidScreen)}
        options={{ title: "Place Bid", headerTintColor: COLORS.primary }}
      />
      <Stack.Screen
        name="LabBookingManage"
        component={withScreenBackground(LabBookingManageScreen)}
        options={{ title: "Manage Order", headerTintColor: COLORS.primary }}
      />
      <Stack.Screen
        name="TrackMap"
        component={withScreenBackground(TrackMapScreen)}
        options={{ title: "Live Map", headerTintColor: COLORS.primary }}
      />
      <Stack.Screen
        name="LabReviews"
        component={withScreenBackground(LabReviewsScreen)}
        options={{ title: "Student Reviews", headerTintColor: COLORS.primary }}
      />
    </Stack.Navigator>
  );
}
