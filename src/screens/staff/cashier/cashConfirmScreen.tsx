import { StyleSheet, Text, View, FlatList, TouchableOpacity, } from 'react-native';
import React, { useEffect, useState } from 'react';
// navigation
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { CashierNav, CashierStackParamList } from '../../../navigation/cashierNavigation';
// api
import { OrderApi, OrderInterface } from '../../../api/order.api';
import { PaymentApi } from '../../../api/payment.api';
// thông báo
import { useNotify } from '../../../providers/notificationProvider';
// icon
import Icon from "react-native-vector-icons/FontAwesome5"
// conponent
import { AppLoadingOverlay } from '../../../components';


type Route = RouteProp<CashierStackParamList, 'CashConfirmScreen'>;


const CashConfirmScreen = () => {
  const navigation = useNavigation<CashierNav>();
  const route = useRoute<Route>();
  const tableId = route.params?.tableId;

  const { success, error, confirm } = useNotify();

  const [orders, setOrders] = useState<OrderInterface[]>([]);
  const [loading, setLoading] = useState(false);

  // khởi tạo
  useEffect(() => {
    fetchOrders();
  }, []);

  // lấy dữ liệu
  const fetchOrders = async () => {
    try {
      const data = await OrderApi.getOrders({ table_id: tableId });
      setOrders(data.filter(order => order.status === 'served'));
    } catch {
      error('Không tải được danh sách order');
    }
  };


  // tổng tiền
  const totalAmount = orders.reduce((sum, o) => sum + Number(o.total_amount), 0);

  // xử lý khi bấm xác nhận
  const confirmCashPayment = () => {
    confirm({
      title: 'Xác nhận thanh toán',
      message: `Tổng tiền ${totalAmount.toLocaleString()} đ\nXác nhận đã nhận tiền mặt?`,
      onConfirm: async () => {
        try {
          setLoading(true);

          await Promise.all(
            orders.map(order =>
              PaymentApi.createPayment(order.id, 'cash')
            )
          );

          success('Thanh toán tiền mặt thành công');
          navigation.popToTop();
        } catch {
          error('Thanh toán thất bại');
        } finally {
          setLoading(false);
        }
      },
    });
  };


  // render item
  const renderOrder = ({ item }: { item: OrderInterface }) => (
    <View style={styles.orderBox}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderTitle}>Order #{item.id}</Text>
        <Text style={styles.served}>Đã phục vụ</Text>
      </View>

      {item.items.map((it, idx) => (
        <View key={idx} style={styles.itemRow}>
          <Text style={styles.itemName}>{it.product.name} x{it.quantity}</Text>
          <Text style={styles.itemPrice}>{(Number(it.price) * it.quantity).toLocaleString()} đ</Text>
        </View>
      ))}

      <Text style={styles.orderTotal}>Tạm tính: {Number(item.total_amount).toLocaleString()} đ</Text>
    </View>
  );

  
  return (
    <>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.goBackButton}>
            <Icon name="arrow-left" size={18} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.titleHeader}>Thanh toán tiền mặt – Bàn {tableId}</Text>
        </View>
        

        {orders.length === 0 ? (
          <Text style={styles.empty}>Không có order cần thanh toán</Text>
        ) : (
          <FlatList
            data={orders}
            keyExtractor={item => item.id.toString()}
            renderItem={renderOrder}
            contentContainerStyle={{ paddingBottom: 140 }}
          />
        )}

        <View style={styles.footer}>
          <Text style={styles.total}>Tổng thanh toán: {totalAmount.toLocaleString()} đ</Text>

          <TouchableOpacity
            style={[
              styles.confirmBtn,
              (loading || orders.length === 0) && { opacity: 0.6 },
            ]}
            disabled={loading || orders.length === 0}
            onPress={confirmCashPayment}
          >
            <Text style={styles.confirmText}>XÁC NHẬN ĐÃ NHẬN TIỀN</Text>
          </TouchableOpacity>
        </View>
      </View>

      <AppLoadingOverlay
        visible={loading}
        title='Đang xử lý'
      />
    </>
  );
};

export default CashConfirmScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa'
  },
  header: {
    backgroundColor: "#0066cc",
    position: "relative",
    padding: 10,
  },
  titleHeader: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    color: "#fff",
  },
  goBackButton: {
    position: "absolute",
    top: 17,
    left: 20,
    height: 50,
    width: 50,
    zIndex: 999,
  },

  orderBox: {
    backgroundColor: '#fff',
    margin: 12,
    padding: 12,
    borderRadius: 8,
    elevation: 2,
  },

  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },

  orderTitle: { fontWeight: 'bold', fontSize: 16 },
  served: { color: '#1976D2', fontWeight: 'bold' },

  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 2,
  },

  itemName: { fontSize: 14 },
  itemPrice: { fontSize: 14 },

  orderTotal: {
    marginTop: 6,
    textAlign: 'right',
    fontWeight: 'bold',
    color: '#D32F2F',
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderColor: '#ddd',
  },

  total: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
    color: '#D32F2F',
  },

  confirmBtn: {
    backgroundColor: '#0066cc',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },

  confirmText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  empty: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
    color: '#666',
  },
});

