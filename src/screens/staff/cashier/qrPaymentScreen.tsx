import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, Image, } from 'react-native'
import React, { useState, useEffect } from 'react'
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native'
import Icon from 'react-native-vector-icons/FontAwesome5'

import { CashierNav, CashierStackParamList } from '../../../navigation/cashierNavigation'
import { PaymentApi } from '../../../api/payment.api'
import { useNotify } from '../../../providers/notificationProvider'

type QRRoute = RouteProp<CashierStackParamList, 'QRPaymentScreen'>

const QRPaymentScreen = () => {
  const route = useRoute<QRRoute>()
  const navigation = useNavigation<CashierNav>()
  const { success, error } = useNotify()

  const { tableId, orderId, qrData } = route.params
  const [checking, setChecking] = useState(true)

  // polling đến khi thanh toán thành công
  useEffect(() => {
    let isMounted = true;

    const interval = setInterval(async () => {
      if (!isMounted) return;

      try {
        const res = await PaymentApi.checkStatus(orderId);

        if (res.paid) {
          clearInterval(interval);

          success("Thanh toán thành công.");

          navigation.reset({
            index: 0,
            routes: [{ name: "ListOrder" }],
          });
        }
      } catch (err) {
        console.log("Check payment error", err);
      }
    }, 5000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [orderId]);


  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.goBackButton}>
          <Icon name="arrow-left" size={18} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Thanh toán QR</Text>
      </View>

      {/* BODY */}
      <View style={styles.body}>
        <Text style={styles.title}>Quét mã để thanh toán</Text>

        <View style={styles.qrBox}>
          <Image
            source={{ uri: qrData }}
            style={styles.qrImage}
            resizeMode="contain"
          />
        </View>

        <ActivityIndicator size="large" color="#2E7D32" />

        <Text style={styles.note}>Đang chờ khách thanh toán...</Text>
      </View>
    </View>
  )
}


export default QRPaymentScreen

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  header: {
    position: "relative",
    backgroundColor: '#0066cc',
    padding: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 16,
    textAlign: "center",
  },
  goBackButton: {
    position: "absolute",
    top: 20,
    left: 20,
    height: 50,
    width: 50,
    zIndex: 999,
  },

  body: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 40,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  qrBox: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    elevation: 4,
    marginBottom: 20,
  },
  note: {
    textAlign: 'center',
    color: '#555',
    marginBottom: 20,
  },
  confirmBtn: {
    backgroundColor: '#2E7D32',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 8,
  },
  confirmText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  qrImage: {
  width: 320,
  height: 320,
},

})
