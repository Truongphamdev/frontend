import { StyleSheet, Text, View, TouchableOpacity, FlatList } from 'react-native'
import React, { useState, useEffect, useCallback } from 'react'
// api
import { OrderApi, type OrderInterface } from '../../../api/order.api'
// icon
import Icon from "react-native-vector-icons/FontAwesome5"
// navigation
import { useNavigation, useFocusEffect } from '@react-navigation/native'
import { ChefNav } from '../../../navigation/chefNavigation'
// thông báo
import { useNotify } from '../../../providers/notificationProvider'
// utils
import { timeAgo } from '../../../utils/time'
// webSocket
import { useWebSocket } from '../../../hooks/useWebsocket'
// âm thanh
import { playSound, playLoopSound, stopSound } from '../../../utils/sound'
// rung
import { vibrateNewOrder } from '../../../utils/haptic'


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
};


const KitchenOrderList = () => {
  const navigation = useNavigation<ChefNav>();
  const [ orders, setOrders ] = useState<OrderInterface[]>([]);
  const { success, error, confirm } = useNotify();
  
  // láy dữ liệu của tất cả order
  const fetchOrders = useCallback(async () => {
    try {
      const orders = await OrderApi.getOrders();

      const filteredAndSorted = [...orders]
        .filter(order => !["served", "paid"].includes(order.status))
        .sort(
          (a, b) =>
            new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime()
        );

      setOrders(filteredAndSorted);
    } catch (err: any) {
      error("Lấy dữ liệu order thất bại.");
    }
  }, [error]);



  // realtime
  useWebSocket((message) => {
    console.log("📌 Realtime orders:", message);

    switch(message.type) {
      case "ORDER_CREATED":
        playSound('order');
        vibrateNewOrder();
        success("Có đơn mới 🔔");
        fetchOrders();
        break;
      case "ORDER_PREPARING":
        if (message.order.status === "paid") {
          setOrders(prev =>
            prev.filter(order => order.id !== message.order.id)
          );
        } else {
          fetchOrders();
        }
        break;
    }
  }, 'ws://10.0.2.2:8000/ws/orders/chef/')


  // test sound
  // useEffect(() => {
  //   const hasPending = orders.some(order => order.status === "pending");

  //   if (hasPending) {
  //     playLoopSound('order');
  //   } else {
  //     stopSound('order');
  //   }
  // }, [orders]);

  // khởi tạo dữ liệu
  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders])
  );


  // màu sắc theo thời gian
  const getTimeColor = (date?: string) => {
    const minutes = Math.floor(
      (Date.now() - new Date(date ?? "").getTime()) / 60000
    );

    if (minutes >= 60) return "#d32f2f";
    if (minutes >= 30) return "#f57c00";
    return "#2e7d32";
  }



  // chưc năng cập nhật trạng thái
  const handleAccept = async (orderId: number) => {
    try {
      await OrderApi.updateStatus(orderId, "preparing");

      setOrders(prev =>
        prev.map(order =>
          order.id === orderId
          ? { ...order, status: "preparing" }
          : order
        )
      );
    } catch (err: any) {
      error("Cập nhật trạng thái thất bại.");
    }
  }


  // load item order
  const renderItem = ({ item }: { item: OrderInterface }) => {
    return (
      <TouchableOpacity
        style={styles.orderCard}
        onPress={() => navigation.navigate("KitchenOrderDetail", { orderId: item.id })}
      >
        {/* HEADER */}
        <View style={styles.rowBetween}>
          <Text style={styles.tableText}>Bàn {item.table_number}</Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: ORDER_STATUS_CONFIG[item.status].bgColor },
          ]}>
            <Text style={[
              styles.statusText,
              { color: ORDER_STATUS_CONFIG[item.status].textColor }
            ]}>
              {ORDER_STATUS_CONFIG[item.status].label}
            </Text>
          </View>
        </View>

        {/* BODY */}
        <View style={styles.rowBetween}>
          <Text style={styles.subText}>{item.items.length} món</Text>
          <Text style={[
            styles.timeText,
            { color: getTimeColor(item.created_at) }
          ]}>
            {timeAgo(item.created_at)} trước
          </Text>
        </View>

        {item.status === "pending" && (
          <TouchableOpacity
            style={styles.acceptButton}
            onPress={() => handleAccept(item.id)}
          >
            <Text style={styles.acceptText}>Xác nhận</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    )
  }

  return (
    <>
      {orders.length === 0 ? (
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.titleHeader}>Danh sách đơn</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Profile")} style={styles.userIcon}>
              <Icon name='user' size={20} color="#0066cc" solid/>
            </TouchableOpacity>
          </View>
  
          <Text style={{ textAlign: "center", marginTop: 20 }}>Hiện tại chưa có đơn...</Text>
        </View>
      ) : (
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.titleHeader}>Danh sách đơn</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Profile")} style={styles.userIcon}>
              <Icon name='user' size={20} color="#0066cc" solid/>
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={orders}
            renderItem={renderItem}
            keyExtractor={(item) => item.id.toLocaleString()}
            style={styles.listOrder}
            contentContainerStyle={{ paddingBottom: 100, }}
          />
        </View>
      )}
      

      {/* Nút FAB menu sản phẩm */}
      <TouchableOpacity
        style={styles.fabButton}
        onPress={() => navigation.navigate("KitchenMenuAvailability")}
      >
        <Icon name='list' size={25} color="#fff" />
      </TouchableOpacity>
    </>
  )
}

export default KitchenOrderList

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f6fa",
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0066cc",
    paddingHorizontal: 12,
  },
  userIcon: {
    position: "absolute",
    right: 20,
    backgroundColor: '#fff',
    width: 32,
    height: 32,
    borderRadius: 15,
    padding: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  titleHeader: {
    flex: 1,
    textAlign: "center",
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },

  listOrder: {
    padding: 16,
  },
  orderCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 3,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },
  tableText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0066cc",
  },
  subText: {
    fontSize: 14,
    color: "#666",
  },
  timeText: {
    fontSize: 14,
    fontWeight: "bold",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: "#ccc",
  },
  statusText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 13,
  },
  acceptButton: {
    marginTop: 8,
    backgroundColor: "#F9A825",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    borderRadius: 8,
  },
  acceptText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
  },

  fabButton: {
    position: "absolute",
    bottom: 50,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#0066cc",
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
  },
})