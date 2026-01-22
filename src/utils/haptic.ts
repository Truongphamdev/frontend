import { Vibration, Platform } from "react-native";

export const vibrateNewOrder = () => {
    if (Platform.OS === 'android') {
        Vibration.vibrate([0, 200, 100, 200]);
    } else {
        Vibration.vibrate(300);
    }
}