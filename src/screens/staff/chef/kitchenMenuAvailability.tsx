import { StyleSheet, Text, View, FlatList, TouchableOpacity } from 'react-native'
import React, { useState, useEffect } from 'react'
// api
import { ProductApi, type ProductInterface } from '../../../api/product.api'
import { CategoryApi, type CategoryInterface } from '../../../api/category.api'
// navigation
import { useNavigation } from '@react-navigation/native'
import { ChefNav } from '../../../navigation/chefNavigation'
// icon
import Icon from "react-native-vector-icons/FontAwesome5"
// thông báo
import { useNotify } from '../../../providers/notificationProvider'
// component
import { AppStatusSwitch } from '../../../components'





const KitchenMenuAvailability = () => {
  const navigation = useNavigation<ChefNav>();
  const [ categories, setCategories ] = useState<CategoryInterface[]>([]);
  const [ expandedCategoryId, setExpandedCategoryId ] = useState<number | null>(null);
    const [ productsByCategory, setProductsByCategory ] = useState<Record<number, ProductInterface[]>>({});
  const { success, error, confirm } = useNotify();


  // lấy dữ liệu danh mục
  const fetchCategories = async () => {
    try {
      const data = await CategoryApi.getAll();
      setCategories(data);
    } catch (err: any) {
      error("Lấy dữ liệu danh mục thất bại.");
    }
  };


  // lấy dữ liệu sản phẩm
  const fetchProductsByCategory = async (categoryId: number) => {
    if (productsByCategory[categoryId]) return;

    try {
      const data = await ProductApi.getList({ category: categoryId });
      setProductsByCategory(prev => ({
        ...prev,
        [categoryId]: data,
      }));
    } catch (err: any) {
      error("Lấy dữ liệu sản phẩm thất bại.");
    }
  };


  // khởi tạo
  useEffect(() => {
    fetchCategories();
  }, []);



  // xử lý khi nhấn danh mục sổ sản phẩm
  const handleToggleCategory = async (categoryId: number) => {
    if (expandedCategoryId === categoryId) {
      setExpandedCategoryId(null);
    } else {
      setExpandedCategoryId(categoryId);
      await fetchProductsByCategory(categoryId);
    }
  };


  // xử lý khi bật tắt món ăn của đầu bếp
  const handleToggleStatusProduct = async ( productId: number, nextValue: boolean, categoryId: number ) => {
    const doToggle = async () => {
      try {
        if (nextValue) {
          await ProductApi.enableMenu(productId);
        } else {
          await ProductApi.disableMenu(productId);
        }

        setProductsByCategory(prev => ({
          ...prev,
          [categoryId]: prev[categoryId].map(p =>
            p.id === productId
            ? { ...p, is_menu_active: nextValue }
            : p
          ),
        }));
      } catch (err: any) {
        error("Cập nhật trạng thái món thất bại");
      }
    };

    if (!nextValue) {
      confirm({
        title: "Xác nhận",
        message: "Bạn muốn tắt món này khỏi menu?",
        onConfirm: doToggle,
      });
    } else {
      await doToggle();
    }
  };


  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.goBackButton}>
          <Icon name='arrow-left' size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.titleHeader}>Danh sách món ăn</Text>
      </View>

      <FlatList
        data={categories}
        keyExtractor={(item) => item.id.toString()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100, }}
        renderItem={({ item }) => {
          const isExpanded = expandedCategoryId === item.id;
          const products = productsByCategory[item.id] || [];

          return (
            <View style={styles.categoryBlock}>
              {/* CATEGORY */}
              <TouchableOpacity
                style={[
                  styles.categoryItem,
                  isExpanded && styles.categoryActive,
                ]}
                onPress={() => handleToggleCategory(item.id)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    isExpanded && styles.categoryTextActive,
                  ]}
                >
                  {item.name}
                </Text>

                <Text style={{ color: isExpanded ? '#fff' : '#666' }}>
                  {isExpanded ? '▲' : '▼'}
                </Text>
              </TouchableOpacity>

                {/* PRODUCTS SỔ XUỐNG */}
                {isExpanded && (
                  <View style={styles.productList}>
                    {products.map(product => (
                      <View key={product.id} style={styles.productItem}>
                        <Text style={styles.productName}>{product.name}</Text>

                        <AppStatusSwitch
                          value={product.is_menu_active ?? false}
                          onToggle={() =>
                            handleToggleStatusProduct(
                              product.id,
                              !product.is_menu_active,
                              item.id
                            )
                          }
                        />
                      </View>
                    ))}
                  </View>
                )}
            </View>
          )
        }}
      />

    </View>
  )
}

export default KitchenMenuAvailability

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

  categoryBlock: {
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 12,
    backgroundColor: '#fff',
    overflow: 'hidden',
    elevation: 5,
  },
  categoryItem: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#f5f5f5',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryActive: {
    backgroundColor: '#0066cc',
  },
  categoryText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  categoryTextActive: {
    color: '#fff',
  },
  productList: {
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginBottom: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eee',
    paddingVertical: 4,
  },
  productItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  productName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#222',
  },
})