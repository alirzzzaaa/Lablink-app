import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { withScreenBackground } from "../components/withScreenBackground";
import { useTabScreenOptions } from "./tabOptions";

import AdminHomeScreen from "../screens/admin/AdminHomeScreen";
import ManageLabsScreen from "../screens/admin/ManageLabsScreen";
import ManageBookingsScreen from "../screens/admin/ManageBookingsScreen";
import ManageUsersScreen from "../screens/admin/ManageUsersScreen";
import ManageReviewsScreen from "../screens/admin/ManageReviewsScreen";

const Tab = createBottomTabNavigator();

const ADMIN_ICONS = {
  Home: "home-outline",
  ManageLabs: "flask-outline",
  ManageBookings: "cube-outline",
  ManageUsers: "people-outline",
  ManageReviews: "chatbubble-ellipses-outline",
};

export default function AdminNavigator() {
  const screenOptions = useTabScreenOptions(ADMIN_ICONS);
  return (
    <Tab.Navigator screenOptions={screenOptions} detachInactiveScreens>
      <Tab.Screen
        name="Home"
        component={withScreenBackground(AdminHomeScreen)}
        options={{ title: "LabLink Admin" }}
      />
      <Tab.Screen
        name="ManageLabs"
        component={withScreenBackground(ManageLabsScreen)}
        options={{ title: "Certify Labs", tabBarLabel: "Labs" }}
      />
      <Tab.Screen
        name="ManageUsers"
        component={withScreenBackground(ManageUsersScreen)}
        options={{ title: "Users", tabBarLabel: "Users" }}
      />
      <Tab.Screen
        name="ManageBookings"
        component={withScreenBackground(ManageBookingsScreen)}
        options={{ title: "Bookings", tabBarLabel: "Orders" }}
      />
      <Tab.Screen
        name="ManageReviews"
        component={withScreenBackground(ManageReviewsScreen)}
        options={{ title: "Feedback", tabBarLabel: "Reviews" }}
      />
    </Tab.Navigator>
  );
}
