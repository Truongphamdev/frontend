import React from "react";
import { createNativeStackNavigator, NativeStackNavigationProp } from "@react-navigation/native-stack";

import TablePaymentScreen from "../screens/staff/cashier/tablePaymentScreen";
import ListOrder from "../screens/staff/cashier/listOrder";
import CashConfirmScreen from "../screens/staff/cashier/cashConfirmScreen";
import QRPaymentScreen from "../screens/staff/cashier/qrPaymentScreen";
import PaymentHistory from "../screens/staff/cashier/paymentHistory";
import Profile from "../screens/profile/profileScreen";

export type CashierStackParamList = {
    TablePaymentScreen: { tableId: number };
    ListOrder: undefined;
    CashConfirmScreen: { tableId: number };
    QRPaymentScreen: { 
        tableId: number;
        orderId: number;
        qrData: string;
     };
    PaymentHistory: undefined;
    Profile: undefined;
}

export type CashierNav = NativeStackNavigationProp<CashierStackParamList>;

const Stack = createNativeStackNavigator<CashierStackParamList>();

const CashierNavigator = () => {
    return (
        <Stack.Navigator initialRouteName="ListOrder" screenOptions={{ headerShown: false, animation: 'fade' }}>
            <Stack.Screen name="TablePaymentScreen" component={TablePaymentScreen} options={{ headerShown: false }}/>
            <Stack.Screen name="ListOrder" component={ListOrder} options={{ headerShown: false }}/>
            <Stack.Screen name="CashConfirmScreen" component={CashConfirmScreen} options={{ headerShown: false }}/>
            <Stack.Screen name="QRPaymentScreen" component={QRPaymentScreen} options={{ headerShown: false }}/>
            <Stack.Screen name="PaymentHistory" component={PaymentHistory} options={{ headerShown: false }}/>
            <Stack.Screen name="Profile" component={Profile} options={{ headerShown: false }}/>
        </Stack.Navigator>
    )
}

export default CashierNavigator;