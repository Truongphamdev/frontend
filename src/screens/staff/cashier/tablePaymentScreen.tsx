import { StyleSheet, Text, View, FlatList, TouchableOpacity } from 'react-native'
import React, { useEffect, useState } from 'react'
// navigation
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native'
import { CashierNav, CashierStackParamList } from '../../../navigation/cashierNavigation'
// api
import { OrderApi, OrderInterface } from '../../../api/order.api'
import { PaymentApi } from '../../../api/payment.api'
// icon
import Icon from 'react-native-vector-icons/FontAwesome5'
import { useNotify } from '../../../providers/notificationProvider'

type TablePaymentScreenRoute = RouteProp<CashierStackParamList, "TablePaymentScreen">;


// trạng thái
const renderStatus = (status: string) => {
  switch (status) {
    case 'pending':
      return { text: 'Chờ xác nhận', color: '#999' };
    case 'preparing':
      return { text: 'Đang chế biến', color: '#FB8C00' };
    case 'served':
      return { text: 'Đã phục vụ', color: '#1976D2' };
    default:
      return { text: status, color: '#000' };
  }
};




const TablePaymentScreen = () => {
  const route = useRoute<TablePaymentScreenRoute>();
  const navigation = useNavigation<CashierNav>();
  const tableId = route.params?.tableId;

  const [order, setOrder] = useState<OrderInterface | null>(null);
  const [loading, setLoading] = useState(true);
  const { success, error } = useNotify();


  // khởi tạo
  useEffect(() => {
    fetchOrders();
  }, []);


  // lấy dữ liêu
  const fetchOrders = async () => {
    try {
      const data = await OrderApi.getOrders({ table_id: tableId });

      const activeOrder = data.find(o => o.status !== 'paid') || null;
      setOrder(activeOrder);
    } catch (err) {
      error("Lấy dữ liệu thất bại");
    } finally {
      setLoading(false);
    }
  };


  // số tiền tổng của bàn với điều kiện các order đã hoàn thành
  const totalAmount =
    order?.status === 'served'
      ? Number(order.total_amount)
      : 0;

  const hasUnfinishedOrder =
    !order || order.status !== 'served';

  // xử lý gọi api qr
  const handleCreateQR = async () => {
    try {
      if (!order) {
        error("Không có order để thanh toán");
        return;
      }

      if (order.status !== 'served') {
        error("Order chưa hoàn thành");
        return;
      }

      const res = await PaymentApi.createPayment(
        order.id,
        "mobile_payment"
      );

      success("Tạo QR thành công");

      if ("qr_url" in res) {
        navigation.navigate("QRPaymentScreen", {
          tableId,
          orderId: order.id,
          qrData: res.qr_url,
        });
      }

    } catch (err) {
      console.log(err);
      error("Tạo QR thất bại");
    }
  };



  // render item
  const renderOrder = ({ item }: { item: OrderInterface }) => {
    const statusInfo = renderStatus(item.status);

    return (
      <View style={styles.orderBox}>
        <View style={styles.orderHeader}>
          <Text style={styles.orderTitle}>Order #{item.id}</Text>
          <Text style={[styles.status, { color: statusInfo.color }]}>
            {statusInfo.text}
          </Text>
        </View>

        {item.items.map((it, index) => (
          <View key={index} style={styles.itemRow}>
            <Text style={styles.itemName}>
              {it.product.name} x{it.quantity}
            </Text>
            <Text style={styles.itemPrice}>
              {(Number(it.price) * it.quantity).toLocaleString()} đ
            </Text>
          </View>
        ))}

        <Text style={styles.orderTotal}>Tổng: {Number(item.total_amount).toLocaleString()} đ</Text>
      </View>
    )
    
  }




  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.goBackButton}>
          <Icon name="arrow-left" size={18} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.titleHeader}>Thanh toán bàn</Text>
      </View>

      {loading ? (
        <Text style={{ textAlign: 'center', marginTop: 20 }}>Đang tải...</Text>
      ) : !order ? (
        <Text style={{ textAlign: 'center', marginTop: 20 }}>
          Bàn chưa có order
        </Text>
      ) : (
        <>
          {/* ORDER DUY NHẤT */}
          <View style={styles.orderBox}>
            <View style={styles.orderHeader}>
              <Text style={styles.orderTitle}>Order #{order.id}</Text>
              <Text
                style={[
                  styles.status,
                  { color: renderStatus(order.status).color },
                ]}
              >
                {renderStatus(order.status).text}
              </Text>
            </View>

            {order.items.map((it, index) => (
              <View key={index} style={styles.itemRow}>
                <Text style={styles.itemName}>
                  {it.product.name} x{it.quantity}
                </Text>
                <Text style={styles.itemPrice}>
                  {(Number(it.price) * it.quantity).toLocaleString()} đ
                </Text>
              </View>
            ))}

            <Text style={styles.orderTotal}>
              Tổng: {Number(order.total_amount).toLocaleString()} đ
            </Text>
          </View>

          {/* FOOTER */}
          <View style={styles.footer}>
            <Text style={styles.totalText}>
              Tổng cộng: {totalAmount.toLocaleString()} đ
            </Text>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[
                  styles.btn,
                  styles.cash,
                  hasUnfinishedOrder && { opacity: 0.5 },
                ]}
                disabled={hasUnfinishedOrder}
                onPress={() =>
                  navigation.navigate("CashConfirmScreen", { tableId })
                }
              >
                <Text style={styles.btnText}>Tiền mặt</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.btn,
                  styles.bank,
                  hasUnfinishedOrder && { opacity: 0.5 },
                ]}
                disabled={hasUnfinishedOrder}
                onPress={handleCreateQR}
              >
                <Text style={styles.btnText}>Chuyển khoản</Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

    </View>
  )
}

export default TablePaymentScreen


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  header: {
    backgroundColor: "#0066cc",
    position: "relative",
    padding: 10,
  },
  titleHeader: {
    fontSize: 30,
    fontWeight: "bold",
    textAlign: "center",
    color: "#fff",
  },
  goBackButton: {
    position: "absolute",
    top: 20,
    left: 20,
    height: 50,
    width: 50,
    zIndex: 999,
  },

  orderBox: {
    backgroundColor: '#fff',
    margin: 12,
    padding: 12,
    borderRadius: 10,
    elevation: 2,
  },
  orderTitle: {
    fontWeight: 'bold',
    marginBottom: 6,
    color: '#333',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  status: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 2,
  },
  itemName: {
    fontSize: 14,
    color: '#444',
  },
  itemPrice: {
    fontSize: 14,
    color: '#444',
  },
  orderTotal: {
    marginTop: 6,
    fontWeight: 'bold',
    color: '#D32F2F',
    textAlign: 'right',
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderColor: '#ddd',
  },
  totalText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
    color: "#ff0000",
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  btn: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 6,
  },
  cash: {
    backgroundColor: '#2E7D32',
  },
  bank: {
    backgroundColor: '#0066cc',
  },
  btnText: {
    color: '#fff',
    fontWeight: 'bold',
  },
})
