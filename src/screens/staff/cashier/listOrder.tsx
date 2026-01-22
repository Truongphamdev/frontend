import { StyleSheet, Text, View, TouchableOpacity, FlatList } from 'react-native'
import React, { useState, useCallback } from 'react'
// api
import { OrderApi, type OrderInterface } from '../../../api/order.api'
// navigation
import { useNavigation, useFocusEffect } from '@react-navigation/native'
import { CashierNav } from '../../../navigation/cashierNavigation'
// thông báo
import { useNotify } from '../../../providers/notificationProvider'
// icon
import Icon from 'react-native-vector-icons/FontAwesome5'




// interface
interface TableOrderGroup {
  table_id: number;
  table_number: number;
  orders: OrderInterface[];
}



const ListOrder = () => {
  const navigation = useNavigation<CashierNav>();
  const [ orders, setOrders ] = useState<TableOrderGroup[]>([]);
  const { success, error } = useNotify();


  // lấy danh sách order
  const fetchOrders = useCallback(async () => {
    try {
      const orders = await OrderApi.getOrders();

      const sorted = [...orders]
      .filter(order => order.status !== "paid")
      .sort(
        (a, b) =>
         new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime()
      )
      setOrders(groupOrdersByTable(sorted) as any);
    } catch (err: any) {
      error("Lấy danh sách order thất bại.");
    }
  }, [error]);


  // group order theo table
  const groupOrdersByTable = (orders: OrderInterface[]): TableOrderGroup[] => {
    const map = new Map<number, TableOrderGroup>();
    orders.forEach(order => {
      if (!map.has(order.table_id)) {
        map.set(order.table_id, {
          table_id: order.table_id,
          table_number: order.table_number,
          orders: [],
        });
      }
      map.get(order.table_id)!.orders.push(order);
    });

    return Array.from(map.values());
  };




  // khởi tạo
  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders])
  );


  const renderItem = ({ item }: { item: TableOrderGroup }) => {
    const allServed = item.orders.every(
      order => order.status === "served" || order.status === "paid"
    );

    const totalAmount = item.orders.reduce(
      (sum, order) => sum + Number(order.total_amount), 0
    );

    return (
      <TouchableOpacity
        style={[
          styles.orderCard,
          allServed && { borderLeftWidth: 5, borderLeftColor: "#2E7D32" },
        ]}
        activeOpacity={0.8}
        onPress={() => navigation.navigate("TablePaymentScreen", { tableId: item.table_id })}
      >
        {/* Header */}
        <View style={styles.orderHeader}>
          <Text style={styles.orderId}>Bàn {item.table_number}</Text>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: allServed ? "#2E7D32" : "#F9A825" },
            ]}
          >
            <Text style={styles.statusText}>{allServed ? "Sẵn sàng thanh toán" : "Chưa xong"}</Text>
          </View>
        </View>

        {/* Body */}
        <View style={styles.orderBody}>
          <Text style={styles.orderText}>Số order: {item.orders.length}</Text>

          <Text style={styles.orderText}>
            Tổng tiền:{" "}
            <Text style={styles.amount}>{totalAmount.toLocaleString()} đ</Text>
          </Text>
        </View>

        {!allServed && (
          <Text style={styles.warningText}>⚠️ Còn món chưa hoàn thành</Text>
        )}
      </TouchableOpacity>
    );
  };




  return (
    <>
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
          keyExtractor={(item) => item.table_id.toLocaleString()}
          style={styles.listOrder}
          contentContainerStyle={{ paddingBottom: 100, }}
        />
      </View>

      {/* nút fab */}


      
    </>
  )
}

export default ListOrder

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
    padding: 12,
    marginBottom: 12,
    elevation: 3,
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderId: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#fff",
  },
  orderBody: {
    marginTop: 8,
  },
  orderText: {
    fontSize: 14,
    marginBottom: 4,
    color: "#555",
  },
  amount: {
    fontWeight: "bold",
    color: "#D32F2F",
  },
  warningText: {
    marginTop: 6,
    fontSize: 12,
    color: "#E65100",
  },
})