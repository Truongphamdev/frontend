import { StyleSheet, Text, View, TouchableOpacity, FlatList } from 'react-native'
import React, { useState, useEffect } from 'react'
// api
import { OrderApi, type OrderInterface } from '../../../api/order.api'
// navigation
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native'
import { ChefNav, ChefStackParamList } from '../../../navigation/chefNavigation'
// thông báo
import { useNotify } from '../../../providers/notificationProvider'
// icon
import Icon from "react-native-vector-icons/FontAwesome5"
// utils
import { timeAgo } from '../../../utils/time'


type KitchenOrderDetailRoute = RouteProp<ChefStackParamList, "KitchenOrderDetail">;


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


const KitchenOrderDetail = () => {
  const navigation = useNavigation<ChefNav>();
  const route = useRoute<KitchenOrderDetailRoute>();
  const orderId = route.params?.orderId;
  const { success, error, confirm } = useNotify();
  const [ order, setOrder ] = useState<OrderInterface | null>(null);

  // lấy chi tiết order
  const fetchOrderById = async (orderId: number) => {
    try {
      const data = await OrderApi.getOrderById(orderId);
      setOrder(data);
    } catch (err: any) {
      error("Lấy dữ liệu chi tiết order thất bại.");
    }
  };


  useEffect(() => {
    if (orderId) {
      fetchOrderById(orderId);
    }
  }, [orderId]);



  // chưc năng cập nhật trạng thái
  // xác nhận
  const handleAccept = async (orderId: number) => {
    try {
      await OrderApi.updateStatus(orderId, "preparing");

    } catch (err: any) {
      error("Cập nhật trạng thái thất bại.");
    }
  }
  // hoàn thành
  const handleCompleted = async (orderId: number) => {
    confirm({
      title: "Xác nhận",
      message: "Món ăn đã hoàn thành?",
      onConfirm: async () => {
        try {
          await OrderApi.updateStatus(orderId, "served");
          success("Món ăn đã hoàn thành.");
          navigation.goBack();
        } catch (err: any) {
          error("Cập nhật trạng thái thất bại.");
        }
      }
    })
  }




  // màn hình khi ko có order
  if (!order) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.goBackButton}>
            <Icon name='arrow-left' size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.titleHeader}>Chi tiết đơn</Text>
        </View>

        <Text style={{ textAlign: "center", marginTop: 20 }}>
          Đang tải đơn hàng...
        </Text>
      </View>
    );
  }


  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.goBackButton}>
          <Icon name='arrow-left' size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.titleHeader}>Chi tiết đơn</Text>
      </View>

      <View style={styles.infoCard}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", }}>
          <Text style={styles.tableNumber}>Bàn {order.table_number}</Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: ORDER_STATUS_CONFIG[order.status].bgColor },
          ]}>
            <Text style={[
              styles.statusText,
              { color: ORDER_STATUS_CONFIG[order.status].textColor }
            ]}>
              {ORDER_STATUS_CONFIG[order.status].label}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", }}>
          <Text style={styles.infoText}>{order?.items.length} món</Text>
          <Text style={styles.infoText}><Icon name='clock' /> {timeAgo(order?.created_at)} trước</Text>
        </View>
      </View>

      <FlatList
        data={order.items}
        keyExtractor={(_, index) => index.toString()}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View style={styles.itemCard}>
            <View style={styles.itemRow}>
              <Text style={styles.itemName}>{item.product.name}</Text>
              <Text style={styles.itemQty}>x{item.quantity}</Text>
            </View>
            {item.description ? (
              <Text style={styles.itemNote}>📝 {item.description}</Text>
            ) : null}
          </View>
        )}
      />

      {/* ACTION */}
      {order.status === "pending" && (
        <TouchableOpacity style={styles.completeBtn} onPress={() => handleAccept(order.id)}>
          <Text style={styles.completeText}>Xác nhận đơn</Text>
        </TouchableOpacity>
      )}

      {order.status === "preparing" && (
        <TouchableOpacity style={styles.completeBtn} onPress={() => handleCompleted(order.id)}>
          <Text style={styles.completeText}>Hoàn thành đơn</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

export default KitchenOrderDetail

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

  infoCard: {
    justifyContent: "space-between",
    padding: 14,
    backgroundColor: "#fff",
    margin: 16,
    borderRadius: 12,
    gap: 5,
    elevation: 3,
  },
  tableNumber: {
    fontSize: 18,
    fontWeight: "900",
    color: "#0066cc",
  },
  infoText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
  },

  itemCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  itemName: {
    fontSize: 16,
  },
  itemQty: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#0066cc",
  },
  itemNote: {
    marginTop: 6,
    fontSize: 13,
    color: "#555",
  },

  completeBtn: {
    backgroundColor: "#F9A825",
    paddingVertical: 14,
    margin: 16,
    borderRadius: 10,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  completeText: {
    color: "#fff",
    fontSize: 16,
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
})