import React, { useMemo, useState } from "react";
import {
  Alert, Image, ImageBackground, KeyboardAvoidingView, Modal, Platform,
  SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput,
  TouchableOpacity, View
} from "react-native";
import * as ImagePicker from "expo-image-picker";

const C = {
  green: "#176B50", dark: "#123D31", mint: "#E8F3ED",
  cream: "#F8F7F2", white: "#FFFFFF", ink: "#1F2933",
  muted: "#718096", line: "#E4E9E5", orange: "#E89B43",
  red: "#C94C4C", blue: "#4776A8"
};

const seedProducts = [
  { id: "p1", title: "جاكيت شتوي رجالي", category: "ملابس", condition: "جيد جدًا", price: 450, image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=900", description: "استخدام خفيف، بحالة ممتازة", status: "approved", seller: "أحمد", delivery: "عند صاحب المنتج", commissionType: "percentage", commissionValue: 15 },
  { id: "p2", title: "ماكينة قهوة", category: "أجهزة منزلية", condition: "جيد", price: 1200, image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900", description: "تعمل بكفاءة وبها جميع الملحقات", status: "approved", seller: "منى", delivery: "تسليم لروبا بيكيا", commissionType: "fixed", commissionValue: 100 },
  { id: "p3", title: "مكتب خشب صغير", category: "أثاث", condition: "مستعمل", price: 900, image: "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=900", description: "مكتب عملي بحالة جيدة", status: "approved", seller: "محمود", delivery: "تسليم لروبا بيكيا", commissionType: "percentage", commissionValue: 10 }
];

const categories = ["الكل", "ملابس", "أجهزة منزلية", "إلكترونيات", "أثاث", "أدوات", "أخرى"];

function money(n) { return `${Number(n || 0).toLocaleString("en-US")} ج.م`; }
function commissionFor(product) {
  return product.commissionType === "fixed"
    ? Number(product.commissionValue || 0)
    : Math.round(Number(product.price || 0) * Number(product.commissionValue || 0) / 100);
}

function Btn({ title, onPress, type = "primary", small = false, disabled = false }) {
  return <TouchableOpacity disabled={disabled} onPress={onPress}
    style={[styles.btn, type === "secondary" && styles.btnSecondary, type === "outline" && styles.btnOutline,
      type === "danger" && styles.btnDanger, small && styles.btnSmall, disabled && { opacity: 0.45 }]}>
    <Text style={[styles.btnText, type !== "primary" && styles.btnTextAlt, small && { fontSize: 12 }]}>{title}</Text>
  </TouchableOpacity>;
}

function Field({ label, value, onChangeText, placeholder, keyboardType, multiline }) {
  return <View style={styles.fieldWrap}>
    <Text style={styles.label}>{label}</Text>
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder || ""}
      placeholderTextColor="#9AA5AE" keyboardType={keyboardType || "default"}
      multiline={multiline} textAlign="right"
      style={[styles.input, multiline && { height: 90, textAlignVertical: "top" }]} />
  </View>;
}

function Choice({ options, value, onChange }) {
  return <View style={styles.choices}>{options.map(o =>
    <TouchableOpacity key={o} onPress={() => onChange(o)}
      style={[styles.choice, value === o && styles.choiceActive]}>
      <Text style={[styles.choiceText, value === o && styles.choiceTextActive]}>{o}</Text>
    </TouchableOpacity>)}</View>;
}

function Header({ title, subtitle }) {
  return <View style={styles.header}>
    <View>
      <Text style={styles.headerTitle}>{title}</Text>
      {!!subtitle && <Text style={styles.headerSub}>{subtitle}</Text>}
    </View>
    <View style={styles.logoMark}><Text style={{fontSize: 22}}>♻️</Text></View>
  </View>;
}

function ProductCard({ item, onPress, admin = false }) {
  return <TouchableOpacity style={styles.productCard} onPress={onPress} activeOpacity={0.88}>
    {item.image ? <Image source={{ uri: item.image }} style={styles.productImage} /> :
      <View style={[styles.productImage, styles.imagePlaceholder]}><Text style={{fontSize:32}}>📦</Text></View>}
    <View style={styles.productInfo}>
      <Text style={styles.productTitle} numberOfLines={1}>{item.title}</Text>
      <Text style={styles.muted}>{item.category} • {item.condition}</Text>
      <Text style={styles.price}>{money(item.price)}</Text>
      {admin && <Text style={styles.muted}>الحالة: {statusLabel(item.status)}</Text>}
    </View>
  </TouchableOpacity>;
}
function statusLabel(s) {
  return s === "pending" ? "بانتظار المراجعة" : s === "approved" ? "معروض للبيع" : s === "sold" ? "تم البيع" : "مرفوض";
}

export default function App() {
  const [tab, setTab] = useState("home");
  const [isAdmin, setIsAdmin] = useState(true); // Demo only: replace with secure account roles in production.
  const [products, setProducts] = useState(seedProducts);
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("الكل");
  const [selected, setSelected] = useState(null);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    title: "", category: "ملابس", condition: "جيد جدًا", description: "",
    seller: "", phone: "", delivery: "تسليم لروبا بيكيا", image: null
  });
  const [adminPrice, setAdminPrice] = useState("");
  const [commissionType, setCommissionType] = useState("نسبة مئوية");
  const [commissionValue, setCommissionValue] = useState("15");

  const visibleProducts = useMemo(() => products.filter(p =>
    p.status === "approved" && (filter === "الكل" || p.category === filter)), [products, filter]);

  const updateForm = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  async function pickImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("محتاجين إذن الصور", "اسمح للتطبيق بالوصول للصور علشان تختار صورة المنتج.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"], allowsEditing: true, aspect: [4, 3], quality: 0.75
    });
    if (!result.canceled) updateForm("image", result.assets[0].uri);
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("محتاجين إذن الكاميرا", "اسمح للتطبيق باستخدام الكاميرا لتصوير المنتج.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.75 });
    if (!result.canceled) updateForm("image", result.assets[0].uri);
  }

  function submitProduct() {
    if (!form.title.trim() || !form.seller.trim() || !form.phone.trim()) {
      Alert.alert("بيانات ناقصة", "اكتب اسم المنتج واسمك ورقم الموبايل.");
      return;
    }
    const item = {
      id: `p${Date.now()}`, title: form.title.trim(), category: form.category,
      condition: form.condition, description: form.description, seller: form.seller.trim(),
      phone: form.phone.trim(), delivery: form.delivery, image: form.image,
      price: 0, status: "pending", commissionType: "percentage", commissionValue: 15
    };
    setProducts(prev => [item, ...prev]);
    setForm({ title: "", category: "ملابس", condition: "جيد جدًا", description: "", seller: "", phone: "", delivery: "تسليم لروبا بيكيا", image: null });
    Alert.alert("وصلنا طلبك", "تم إرسال المنتج للمراجعة. هنراجع الصور والبيانات ونتواصل معاك.");
    setTab("my");
  }

  function openAdmin(item) {
    setSelected(item);
    setAdminPrice(String(item.price || ""));
    setCommissionType(item.commissionType === "fixed" ? "مبلغ ثابت" : "نسبة مئوية");
    setCommissionValue(String(item.commissionValue || 15));
    setModal(true);
  }

  function approveSelected() {
    const price = Number(adminPrice);
    const val = Number(commissionValue);
    if (!price || price <= 0 || !val || val <= 0) {
      Alert.alert("راجع البيانات", "أدخل سعر بيع وعمولة صحيحين.");
      return;
    }
    setProducts(prev => prev.map(p => p.id === selected.id ? {
      ...p, price, status: "approved",
      commissionType: commissionType === "مبلغ ثابت" ? "fixed" : "percentage",
      commissionValue: val
    } : p));
    setModal(false);
    Alert.alert("تم النشر", "المنتج أصبح ظاهرًا في المتجر.");
  }

  function rejectSelected() {
    setProducts(prev => prev.map(p => p.id === selected.id ? { ...p, status: "rejected" } : p));
    setModal(false);
  }

  function buyProduct(item) {
    Alert.alert("تأكيد طلب الشراء", `تأكيد طلب ${item.title} بسعر ${money(item.price)}؟`, [
      { text: "رجوع", style: "cancel" },
      { text: "تأكيد الطلب", onPress: () => {
        setOrders(prev => [{ id: `o${Date.now()}`, productId: item.id, title: item.title, price: item.price, status: "new" }, ...prev]);
        Alert.alert("تم تسجيل الطلب", "تم تسجيل طلبك مبدئيًا. فريق روبا بيكيا هيتواصل معاك لتأكيد التوفر والتوصيل.");
      }}
    ]);
  }

  const pending = products.filter(p => p.status === "pending");
  const approved = products.filter(p => p.status === "approved");
  const totalCommission = products.filter(p => p.status === "sold").reduce((s, p) => s + commissionFor(p), 0);

  return <SafeAreaView style={styles.safe}>
    <StatusBar backgroundColor={C.cream} barStyle="dark-content" />
    <View style={styles.topBrand}>
      <Text style={styles.brandName}>روبا بيكيا</Text>
      <Text style={styles.brandTag}>حاجتك القديمة.. قيمة جديدة</Text>
    </View>

    {tab === "home" && <ScrollView contentContainerStyle={styles.page}>
      <Header title="حاجات تستاهل فرصة تانية" subtitle="اختار اللي محتاجه من منتجات مستعملة تم مراجعتها" />
      <View style={styles.hero}>
        <Text style={styles.heroEyebrow}>بيع • اشتري • وفّر</Text>
        <Text style={styles.heroTitle}>حوّل الحاجات اللي مش بتستخدمها لفلوس</Text>
        <Text style={styles.heroText}>ابعتلنا صورة الحاجة، وإحنا نراجعها ونساعدك تعرضها للبيع.</Text>
        <Btn title="اعرض حاجتك دلوقتي" onPress={() => setTab("add")} />
      </View>
      <Text style={styles.sectionTitle}>تصفح المنتجات</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8, paddingBottom: 12}}>
        {categories.map(c => <TouchableOpacity key={c} onPress={() => setFilter(c)}
          style={[styles.filter, filter === c && styles.filterActive]}>
          <Text style={[styles.filterText, filter === c && styles.filterTextActive]}>{c}</Text>
        </TouchableOpacity>)}
      </ScrollView>
      <View style={styles.productGrid}>
        {visibleProducts.length ? visibleProducts.map(p => <ProductCard key={p.id} item={p} onPress={() => {setSelected(p); setModal(true);}} />)
          : <Text style={styles.empty}>مفيش منتجات في القسم ده حاليًا.</Text>}
      </View>
      <Text style={styles.note}>* الأسعار والطلبات في النسخة التجريبية للتوضيح، وتأكيد البيع بيتم من خلال الإدارة.</Text>
    </ScrollView>}

    {tab === "add" && <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{flex:1}}>
      <ScrollView contentContainerStyle={styles.page}>
        <Header title="اعرض حاجتك" subtitle="املأ البيانات الأساسية وابعت المنتج للمراجعة" />
        <View style={styles.formCard}>
          <Text style={styles.label}>صورة المنتج</Text>
          {form.image ? <Image source={{uri: form.image}} style={styles.preview} /> :
            <View style={styles.uploadBox}><Text style={{fontSize:30}}>📷</Text><Text style={styles.muted}>صورة واضحة للمنتج من أكتر من زاوية</Text></View>}
          <View style={styles.row}>
            <View style={{flex:1}}><Btn title="اختار صورة" type="secondary" onPress={pickImage} /></View>
            <View style={{flex:1}}><Btn title="افتح الكاميرا" type="outline" onPress={takePhoto} /></View>
          </View>
          <Field label="اسم المنتج *" value={form.title} onChangeText={v => updateForm("title", v)} placeholder="مثال: موبايل سامسونج A52" />
          <Text style={styles.label}>القسم</Text>
          <Choice options={categories.filter(x => x !== "الكل")} value={form.category} onChange={v => updateForm("category", v)} />
          <Text style={styles.label}>حالة المنتج</Text>
          <Choice options={["جديد", "ممتاز", "جيد جدًا", "جيد", "مستعمل"]} value={form.condition} onChange={v => updateForm("condition", v)} />
          <Field label="وصف مختصر" value={form.description} onChangeText={v => updateForm("description", v)} placeholder="اكتب أي تفاصيل أو عيوب موجودة..." multiline />
          <Field label="اسمك *" value={form.seller} onChangeText={v => updateForm("seller", v)} placeholder="الاسم" />
          <Field label="رقم الموبايل *" value={form.phone} onChangeText={v => updateForm("phone", v)} placeholder="01xxxxxxxxx" keyboardType="phone-pad" />
          <Text style={styles.label}>طريقة تسليم المنتج</Text>
          <Choice options={["تسليم لروبا بيكيا", "عند صاحب المنتج"]} value={form.delivery} onChange={v => updateForm("delivery", v)} />
          <Text style={styles.note}>إرسال المنتج لا يعني الموافقة على عرضه. الإدارة هتراجع الحالة والسعر والعمولة قبل النشر.</Text>
          <Btn title="إرسال للمراجعة" onPress={submitProduct} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>}

    {tab === "my" && <ScrollView contentContainerStyle={styles.page}>
      <Header title="طلباتي ومنتجاتي" subtitle="تابع حالة المنتجات اللي بعتها وطلبات الشراء" />
      <View style={styles.statsRow}>
        <View style={styles.stat}><Text style={styles.statNum}>{products.filter(p=>p.status==="pending").length}</Text><Text style={styles.muted}>قيد المراجعة</Text></View>
        <View style={styles.stat}><Text style={styles.statNum}>{products.filter(p=>p.status==="approved").length}</Text><Text style={styles.muted}>معروض للبيع</Text></View>
        <View style={styles.stat}><Text style={styles.statNum}>{orders.length}</Text><Text style={styles.muted}>طلبات شراء</Text></View>
      </View>
      <Text style={styles.sectionTitle}>المنتجات المرسلة</Text>
      {products.filter(p => p.seller && p.seller !== "أحمد" && p.seller !== "منى" && p.seller !== "محمود").map(p =>
        <View key={p.id} style={styles.listCard}>
          <Text style={styles.listTitle}>{p.title}</Text><Text style={styles.muted}>{statusLabel(p.status)}</Text>
          {p.status === "approved" && <Text style={styles.price}>{money(p.price)}</Text>}
        </View>)}
      <Text style={styles.sectionTitle}>طلبات الشراء</Text>
      {orders.length ? orders.map(o => <View key={o.id} style={styles.listCard}><Text style={styles.listTitle}>{o.title}</Text><Text style={styles.muted}>{money(o.price)} • طلب مبدئي</Text></View>)
        : <Text style={styles.empty}>لسه مفيش طلبات شراء.</Text>}
    </ScrollView>}

    {tab === "admin" && <ScrollView contentContainerStyle={styles.page}>
      <Header title="لوحة الإدارة" subtitle="راجع المنتجات وحدد سعر البيع والعمولة" />
      <View style={styles.statsRow}>
        <View style={styles.stat}><Text style={styles.statNum}>{pending.length}</Text><Text style={styles.muted}>طلبات جديدة</Text></View>
        <View style={styles.stat}><Text style={styles.statNum}>{approved.length}</Text><Text style={styles.muted}>منتجات منشورة</Text></View>
        <View style={styles.stat}><Text style={styles.statNum}>{money(totalCommission)}</Text><Text style={styles.muted}>عمولات مبيعات</Text></View>
      </View>
      <Text style={styles.sectionTitle}>طلبات محتاجة مراجعة</Text>
      {pending.length ? pending.map(p => <ProductCard key={p.id} item={p} admin onPress={() => openAdmin(p)} />)
        : <Text style={styles.empty}>مفيش طلبات جديدة للمراجعة.</Text>}
      <Text style={styles.sectionTitle}>المنتجات المنشورة</Text>
      {approved.map(p => <ProductCard key={p.id} item={p} admin onPress={() => openAdmin(p)} />)}
      <View style={styles.adminHint}><Text style={styles.adminHintText}>وضع الأدمن تجريبي في النسخة دي. قبل الإطلاق لازم نضيف تسجيل دخول وصلاحيات آمنة وقاعدة بيانات مشتركة.</Text></View>
    </ScrollView>}

    {tab === "profile" && <ScrollView contentContainerStyle={styles.page}>
      <Header title="حسابي" subtitle="إعدادات روبا بيكيا" />
      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>نوع الحساب</Text>
        <Text style={styles.muted}>التبديل هنا للمعاينة فقط، مش نظام صلاحيات حقيقي.</Text>
        <Choice options={["عميل", "أدمن"]} value={isAdmin ? "أدمن" : "عميل"} onChange={v => {setIsAdmin(v === "أدمن"); if (v !== "أدمن" && tab === "admin") setTab("home");}} />
        <Text style={styles.sectionTitle}>سياسة العمولة المقترحة</Text>
        <Text style={styles.body}>تقدر تحدد لكل منتج نسبة مئوية أو مبلغ ثابت بعد تقييمه. لازم توضح العمولة للبائع ويوافق عليها قبل نشر المنتج.</Text>
        <Text style={styles.sectionTitle}>عن روبا بيكيا</Text>
        <Text style={styles.body}>منصة لإعادة بيع المنتجات المستعملة بطريقة منظمة وآمنة، مع مراجعة المنتج قبل عرضه.</Text>
      </View>
    </ScrollView>}

    <View style={styles.nav}>
      {[
        ["home","الرئيسية","⌂"], ["add","اعرض حاجة","＋"], ["my","طلباتي","▤"],
        ...(isAdmin ? [["admin","الإدارة","▦"]] : []), ["profile","حسابي","◉"]
      ].map(([key,label,icon]) => <TouchableOpacity key={key} style={styles.navItem} onPress={() => setTab(key)}>
        <Text style={[styles.navIcon, tab === key && {color:C.green}]}>{icon}</Text>
        <Text style={[styles.navText, tab === key && {color:C.green, fontWeight:"800"}]}>{label}</Text>
      </TouchableOpacity>)}
    </View>

    <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}>
      <View style={styles.modalShade}>
        <View style={styles.modalCard}>
          <TouchableOpacity style={styles.close} onPress={() => setModal(false)}><Text style={{fontSize:22}}>×</Text></TouchableOpacity>
          {selected && <ScrollView>
            {selected.image && <Image source={{uri:selected.image}} style={styles.modalImage} />}
            <Text style={styles.modalTitle}>{selected.title}</Text>
            <Text style={styles.muted}>{selected.category} • {selected.condition}</Text>
            <Text style={styles.body}>{selected.description}</Text>
            {tab === "admin" ? <>
              <Field label="سعر البيع المقترح (جنيه)" value={adminPrice} onChangeText={setAdminPrice} keyboardType="numeric" />
              <Text style={styles.label}>نوع العمولة</Text>
              <Choice options={["نسبة مئوية","مبلغ ثابت"]} value={commissionType} onChange={setCommissionType} />
              <Field label={commissionType === "نسبة مئوية" ? "نسبة العمولة %" : "قيمة العمولة بالجنيه"} value={commissionValue} onChangeText={setCommissionValue} keyboardType="numeric" />
              {!!Number(adminPrice) && !!Number(commissionValue) && <View style={styles.commissionBox}>
                <Text style={styles.body}>عمولة روبا بيكيا: {money(commissionType === "مبلغ ثابت" ? Number(commissionValue) : Number(adminPrice)*Number(commissionValue)/100)}</Text>
                <Text style={styles.body}>صافي البائع: {money(Number(adminPrice) - (commissionType === "مبلغ ثابت" ? Number(commissionValue) : Number(adminPrice)*Number(commissionValue)/100))}</Text>
              </View>}
              <Btn title="موافقة ونشر المنتج" onPress={approveSelected} />
              <Btn title="رفض المنتج" type="danger" onPress={rejectSelected} />
            </> : <>
              <Text style={styles.price}>{money(selected.price)}</Text>
              <Text style={styles.muted}>البائع: {selected.seller}</Text>
              <Btn title="اطلب المنتج" onPress={() => {setModal(false); buyProduct(selected);}} />
            </>}
          </ScrollView>}
        </View>
      </View>
    </Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.cream},
  topBrand:{paddingHorizontal:18,paddingTop:8,paddingBottom:10,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  brandName:{fontSize:23,fontWeight:"900",color:C.green},
  brandTag:{fontSize:11,color:C.muted},
  page:{padding:16,paddingBottom:28},
  header:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:16},
  headerTitle:{fontSize:22,fontWeight:"900",color:C.dark,textAlign:"right"},
  headerSub:{fontSize:12,color:C.muted,marginTop:4,textAlign:"right"},
  logoMark:{width:44,height:44,borderRadius:15,backgroundColor:C.mint,alignItems:"center",justifyContent:"center"},
  hero:{backgroundColor:C.dark,borderRadius:22,padding:20,marginBottom:22},
  heroEyebrow:{color:"#B9E3CF",fontSize:12,fontWeight:"800",textAlign:"right"},
  heroTitle:{color:C.white,fontSize:23,fontWeight:"900",textAlign:"right",marginTop:8,lineHeight:32},
  heroText:{color:"#D5E5DD",fontSize:13,textAlign:"right",lineHeight:22,marginTop:8,marginBottom:14},
  btn:{backgroundColor:C.green,borderRadius:12,paddingVertical:13,paddingHorizontal:15,alignItems:"center",justifyContent:"center",marginTop:8},
  btnSecondary:{backgroundColor:C.mint},btnOutline:{backgroundColor:C.white,borderWidth:1,borderColor:C.green},
  btnDanger:{backgroundColor:"#FCEAEA"},btnSmall:{paddingVertical:8,paddingHorizontal:10},
  btnText:{color:C.white,fontWeight:"800",fontSize:14},btnTextAlt:{color:C.green},
  sectionTitle:{fontSize:17,fontWeight:"900",color:C.dark,textAlign:"right",marginTop:10,marginBottom:12},
  filter:{paddingHorizontal:14,paddingVertical:9,borderRadius:20,backgroundColor:C.white,borderWidth:1,borderColor:C.line},
  filterActive:{backgroundColor:C.green,borderColor:C.green},filterText:{color:C.muted,fontSize:12,fontWeight:"700"},
  filterTextActive:{color:C.white},
  productGrid:{gap:10},
  productCard:{backgroundColor:C.white,borderRadius:16,borderWidth:1,borderColor:C.line,padding:10,flexDirection:"row",gap:12,marginBottom:10},
  productImage:{width:104,height:100,borderRadius:12,backgroundColor:"#EDF1ED"},
  imagePlaceholder:{alignItems:"center",justifyContent:"center"},
  productInfo:{flex:1,justifyContent:"center",alignItems:"flex-end"},
  productTitle:{fontSize:15,fontWeight:"900",color:C.ink,textAlign:"right"},
  muted:{fontSize:11,color:C.muted,textAlign:"right",marginTop:4},
  price:{fontSize:16,fontWeight:"900",color:C.green,textAlign:"right",marginTop:8},
  note:{fontSize:11,color:C.muted,textAlign:"right",lineHeight:18,marginVertical:12},
  formCard:{backgroundColor:C.white,borderRadius:18,padding:15,borderWidth:1,borderColor:C.line},
  label:{fontSize:13,fontWeight:"800",color:C.ink,textAlign:"right",marginTop:13,marginBottom:7},
  fieldWrap:{marginTop:4},
  input:{borderWidth:1,borderColor:C.line,borderRadius:11,paddingHorizontal:12,paddingVertical:11,fontSize:14,color:C.ink,backgroundColor:"#FCFDFC"},
  choices:{flexDirection:"row",flexWrap:"wrap",gap:7,justifyContent:"flex-end"},
  choice:{borderWidth:1,borderColor:C.line,borderRadius:20,paddingHorizontal:12,paddingVertical:8,backgroundColor:C.white},
  choiceActive:{backgroundColor:C.mint,borderColor:C.green},
  choiceText:{fontSize:11,color:C.muted,fontWeight:"700"},choiceTextActive:{color:C.green},
  uploadBox:{height:130,borderWidth:1,borderStyle:"dashed",borderColor:"#A8BDB0",borderRadius:14,alignItems:"center",justifyContent:"center",backgroundColor:"#F7FBF8",gap:7},
  preview:{width:"100%",height:180,borderRadius:14,marginBottom:8},
  row:{flexDirection:"row",gap:8},
  statsRow:{flexDirection:"row",gap:8,marginBottom:16},
  stat:{flex:1,backgroundColor:C.white,borderRadius:14,padding:12,alignItems:"center",borderWidth:1,borderColor:C.line},
  statNum:{fontSize:19,fontWeight:"900",color:C.green},
  empty:{textAlign:"center",color:C.muted,padding:22,fontSize:13},
  listCard:{backgroundColor:C.white,padding:14,borderRadius:13,marginBottom:9,borderWidth:1,borderColor:C.line},
  listTitle:{fontWeight:"800",fontSize:14,color:C.ink,textAlign:"right"},
  adminHint:{backgroundColor:"#FFF5E7",padding:12,borderRadius:12,marginTop:15},
  adminHintText:{fontSize:11,color:"#8A5B1D",textAlign:"right",lineHeight:18},
  body:{fontSize:13,color:C.ink,textAlign:"right",lineHeight:22,marginVertical:8},
  nav:{height:66,backgroundColor:C.white,borderTopWidth:1,borderTopColor:C.line,flexDirection:"row",justifyContent:"space-around",alignItems:"center",paddingHorizontal:4},
  navItem:{flex:1,alignItems:"center",justifyContent:"center",gap:2},
  navIcon:{fontSize:21,color:C.muted},navText:{fontSize:10,color:C.muted},
  modalShade:{flex:1,backgroundColor:"rgba(0,0,0,0.45)",justifyContent:"flex-end"},
  modalCard:{backgroundColor:C.white,borderTopLeftRadius:22,borderTopRightRadius:22,padding:18,maxHeight:"88%"},
  close:{alignSelf:"flex-start",padding:4},modalImage:{width:"100%",height:190,borderRadius:14,marginBottom:12},
  modalTitle:{fontSize:20,fontWeight:"900",color:C.dark,textAlign:"right"},
  commissionBox:{backgroundColor:C.mint,padding:12,borderRadius:12,marginVertical:10}
});
