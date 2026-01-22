import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native'
import React, { useState, useCallback, useMemo } from 'react'
// api
import { TableApi, type TableInterface } from '../../../api/table.api'
import { CartApi } from '../../../api/cart.api'
import { OrderApi, type OrderInterface } from '../../../api/order.api'
// navigation
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native'
import { WaiterNav, WaiterStackParamList } from '../../../navigation/waiterNavigation'
// thông báo
import { useNotify } from '../../../providers/notificationProvider'
// icon
import Icon from "react-native-vector-icons/FontAwesome5"
// cấu hình ngày giờ
import { formatDateTime } from '../../../utils/date'
// âm thanh
import { playSound } from '../../../utils/sound'
import { vibrateNewOrder } from '../../../utils/haptic'
// Ws
import { useWebSocket } from '../../../hooks/useWebsocket'

type WaiterTableOrderDetailProp = RouteProp<WaiterStackParamList, "TableOrderDetail">;

const TableOrderDetail = () => {
  const navigation = useNavigation<WaiterNav>();
  const route = useRoute<WaiterTableOrderDetailProp>();
  const tableId = route.params?.tableId;
  const [ table, setTable ] = useState<TableInterface>();
  const { success, error, confirm } = useNotify();
  const [ orders, setOrders ] = useState<OrderInterface[]>([]);


  // lấy dữ liệu bàn
  const fetchTable = useCallback(async (id: number) => {
    try {
      const data = await TableApi.getById(id);
      setTable(data);
    } catch (err: any) {
      error("Lấy dữ liệu bàn thất bại.");
    }
  }, []);



  // --- REALTIME ORDER ---
  useWebSocket((message) => {
    console.log("📌 Realtime order:", message);

    switch(message.type) {
      case "ORDER_CREATED":
        fetchOrders();
        break;
      case "ORDER_SERVED":
        if (message.order.table_id === tableId) {
          playSound('order_completed');
          vibrateNewOrder();
          fetchOrders();
        }
        break;
      case "ORDER_PAID":
        if (message.order.table_id === tableId) {
          success(`Bàn ${message.order.table_id} đã được thanh toán.`);
          navigation.reset({
            index: 0,
            routes: [{ name: "TableList" }],
          });
        }
        break;
      default:
        console.log("❓ Unknown table realtime type", message.type);
        break;
    }
  }, 'ws://10.0.2.2:8000/ws/orders/waiter/');



  // lấy dữ liệu khi có order
  const fetchOrders = async () => {
    if (!tableId) return;

    try {
      const data = await OrderApi.getOrders({ table_id: tableId });

      const filtered = [...data].filter(order => order.status !== 'paid');

      setOrders(filtered);
    } catch (err: any) {
      error("Lấy dữ liệu order thất bại.");
    }
  };



  // gọi mỗi lần quay lại màn hình
  useFocusEffect(
    useCallback(() => {
      if (tableId) {
        fetchTable(tableId);
        fetchOrders();
      }
    }, [fetchTable, tableId])
  );



  // hàm tạo cart
  const handleOpenCart = async () => {
    try {
      // kiểm tra cart
      let cart = await CartApi.getByTable(tableId!);
      // nếu chưa có cart => tạo cart
      if (!cart || !cart.id) {
        cart = await CartApi.createCart(tableId!);
      }

      navigation.navigate("MenuProductWaiter", { cartId: cart.id });
    } catch (err: any) {
      error("Không thể mở gọi món")
    }
  };



  // trạng thái
  const ORDER_STATUS_CONFIG: Record<OrderInterface['status'], { label: string; bgColor: string, textColor: string }> = {
    pending: {
      label: "Chờ xác nhận",
      bgColor: "#BDBDBD",
      textColor: "#000",
    },
    preparing: {
      label: "Đang chế biến",
      bgColor: "#F9A825",
      textColor: "#fff",
    },
    served: {
      label: "Đã hoàn thành",
      bgColor: "#2E7D32",
      textColor: "#fff",
    },
    paid: {
      label: "Đã thanh toán",
      bgColor: "#1565C0",
      textColor: "#fff",
    },
  }
  

  // tổng tiền toàn bộ order
  const totalPreparingAmount = useMemo(() => {
    return orders
      .filter(order => order.status === "served")
      .reduce((sum, order) => sum + Number(order.total_amount), 0);
  }, [orders]);



  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate("TableList")} style={styles.goBackButton}>
          <Icon name='arrow-left' size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.titleHeader}>Chi tiết bàn {table?.number}</Text>
      </View>

      {table && (
        <>
          {/* THÔNG TIN BÀN */}
          <View style={styles.card}>
            <Text style={styles.tableTitle}>Bàn {table.number}</Text>
            <Text style={styles.subText}>{table.capacity} chỗ · Trạng thái: Có khách</Text>
            <TouchableOpacity style={styles.addButton} onPress={handleOpenCart}>
              <Icon name="plus" size={14} color="#fff" />
              <Text style={styles.addButtonText}>Gọi món</Text>
            </TouchableOpacity>
          </View>


          {/* DANH SÁCH ORDER */}
          <ScrollView
            contentContainerStyle={styles.boxOrder}
            showsVerticalScrollIndicator={false}
            style={styles.orderScroll}
          >
            <Text style={styles.sectionTitle}>Danh sách đơn</Text>

            {orders.length === 0 && (
              <Text>Chưa có order nào</Text>
            )}

            {orders.map(order => (
                <View key={order.id} style={styles.cardOrder}>
                  
                  <View style={{ marginBottom: 6 }}>
                    <Text>Order bàn {table.id}</Text>
                    <View style={styles.statusOrder}>
                      <Text>Trạng thái: </Text>
                      <Text
                        style={[
                          styles.statusLabel,
                          {
                            backgroundColor: ORDER_STATUS_CONFIG[order.status].bgColor,
                            color: ORDER_STATUS_CONFIG[order.status].textColor,
                          }
                        ]}
                      >
                        {ORDER_STATUS_CONFIG[order.status].label}
                      </Text>
                    </View>
                    {order.created_at && (
                      <Text>Thời gian: {formatDateTime(order.created_at)}</Text>
                    )}
                  </View>

                  {order.items.map((item, index) => (
                    <View key={index} style={styles.orderItem}>
                      <View>
                        <Text style={styles.orderName}>{item.product.name} x {item.quantity}</Text>
                        {item.description && (
                          <Text>{item.description}</Text>
                        )}
                      </View>

                      <Text style={styles.orderPrice}>{Number(item.price).toLocaleString("vi-VN")}đ</Text>
                    </View>
                  ))}

                  <View style={styles.boxTotalOrderPrice}>
                    <Text>Tổng tiền:</Text>
                    <Text style={styles.totalOrderPrice}>{Number(order.total_amount).toLocaleString("vi-VN")}đ</Text>
                  </View>
                </View>
              ))
            }
          </ScrollView>

          <View style={styles.footer}>
            <Text style={styles.totalText}>Số tiền cần thanh toán</Text>
            <Text style={styles.totalPrice}>{totalPreparingAmount.toLocaleString()}đ</Text>
          </View>

        </>
      )}
    </View>
  )
}

export default TableOrderDetail

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f6fa",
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

  card: {
    backgroundColor: "#fff",
    padding: 16,
    marginBottom: 12,
    elevation: 3,
  },
  tableTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#333",
  },
  subText: {
    marginTop: 4,
    fontSize: 14,
    color: "#666",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0066cc",
    paddingVertical: 14,
    borderRadius: 10,
    marginTop: 8,
    gap: 8,
  },
  addButtonText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
  },
  // order
  orderScroll: {
    flex: 1,
    marginBottom: 130,
  },
  boxOrder: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 16,
    marginVertical: 8,
    marginHorizontal: 16,
    elevation: 3,
  },
  cardOrder: {
    marginBottom: 16,
    borderBottomColor: "#7f7f7f",
    borderBottomWidth: 1,
    paddingBottom: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#333",
  },
  statusOrder: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  statusLabel: {
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    fontSize: 16,
    fontWeight: "bold",
  },
  orderItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  orderName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  orderPrice: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#333",
  },
  boxTotalOrderPrice: {
    flexDirection: "row",
    marginTop: 10,
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  totalOrderPrice: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#ff0000",
  },


  // trạng thái
  pending: {
    color: "#999",
    fontSize: 13,
  },
  cooking: {
    color: "#F9A825",
    fontSize: 13,
  },
  done: {
    color: "#0fbe15",
    fontSize: 13,
  },

  footer: {
    position: "absolute",
    bottom: 0,
    width: '100%',
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    paddingBottom: 30,
    gap: 16,
    elevation: 3,
  },
  totalText: {
    fontSize: 18,
    fontWeight: "bold",
  },
  totalPrice: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#ff0000",
  },
})