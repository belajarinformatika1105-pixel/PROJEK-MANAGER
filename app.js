// ======================== KONFIGURASI ========================
const API_BASE = 'https://dummyjson.com/products';

// DOM Elements
const productForm = document.getElementById('productForm');
const productNameInput = document.getElementById('productName');
const productPriceInput = document.getElementById('productPrice');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const productGrid = document.getElementById('productGrid');
const loadingIndicator = document.getElementById('loadingIndicator');
const formMessageDiv = document.getElementById('formMessage');

let currentEditId = null;
let currentEditProductElement = null;

function showFormMessage(message, isError = true, timeout = 4000) {
  formMessageDiv.textContent = message;
  formMessageDiv.className = `message-area ${isError ? 'error' : 'success'}`;
  formMessageDiv.style.display = 'flex';
  if (timeout > 0) {
    setTimeout(() => {
      formMessageDiv.style.display = 'none';
      formMessageDiv.className = 'message-area';
      formMessageDiv.textContent = '';
    }, timeout);
  }
}

function resetFormToAddMode() {
  productNameInput.value = '';
  productPriceInput.value = '';
  currentEditId = null;
  currentEditProductElement = null;
  submitBtn.innerHTML = '➕ Tambah Produk';
  submitBtn.classList.remove('warning');
  submitBtn.classList.add('primary');
  if (formMessageDiv) formMessageDiv.style.display = 'none';
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>]/g, function(m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  });
}

function formatPrice(price) {
  let num = Number(price);
  if (isNaN(num)) return price;
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
}

function createProductElement(product) {
  const productDiv = document.createElement('div');
  productDiv.className = 'product-item';
  productDiv.setAttribute('data-product-id', product.id);
  productDiv.innerHTML = `
    <div class="product-info">
      <div class="product-name">📌 ${escapeHtml(product.title)}</div>
      <div class="product-price">💰 ${formatPrice(product.price)}</div>
    </div>
    <div class="product-actions">
      <button class="edit-product-btn warning">✏️ Edit</button>
      <button class="delete-product-btn danger">🗑️ Hapus</button>
    </div>
  `;
  const editBtn = productDiv.querySelector('.edit-product-btn');
  editBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handleEditProduct(product.id, product.title, product.price, productDiv);
  });
  const deleteBtn = productDiv.querySelector('.delete-product-btn');
  deleteBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    await handleDeleteProduct(product.id, productDiv);
  });
  return productDiv;
}

function updateProductElementInUI(productElement, updatedProduct) {
  if (!productElement) return;
  const infoDiv = productElement.querySelector('.product-info');
  if (infoDiv) {
    const nameSpan = infoDiv.querySelector('.product-name');
    if (nameSpan) nameSpan.innerHTML = `📌 ${escapeHtml(updatedProduct.title)}`;
    const priceSpan = infoDiv.querySelector('.product-price');
    if (priceSpan) priceSpan.innerHTML = `💰 ${formatPrice(updatedProduct.price)}`;
  }
}

async function fetchAndDisplayProducts() {
  try {
    loadingIndicator.style.display = 'block';
    productGrid.innerHTML = '';
    const response = await fetch(`${API_BASE}?limit=30&select=id,title,price`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const products = data.products || [];
    if (products.length === 0) {
      productGrid.innerHTML = '<div class="empty-state">✨ Belum ada produk. Tambahkan produk baru!</div>';
    } else {
      products.forEach(product => {
        productGrid.appendChild(createProductElement(product));
      });
    }
  } catch (error) {
    productGrid.innerHTML = `<div class="empty-state" style="color:#b91c1c;">❌ Gagal memuat produk: ${error.message}</div>`;
    showFormMessage('Gagal memuat produk dari server.', true);
  } finally {
    loadingIndicator.style.display = 'none';
  }
}

async function addProduct(title, price) {
  try {
    const response = await fetch(`${API_BASE}/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title.trim(), price: Number(price) })
    });
    if (!response.ok) throw new Error(`Server error: ${response.status}`);
    const createdProduct = await response.json();
    if (!createdProduct.id) throw new Error('ID tidak valid');
    const newElement = createProductElement(createdProduct);
    productGrid.appendChild(newElement);
    showFormMessage(`✅ Berhasil menambahkan "${createdProduct.title}"`, false, 2000);
    resetFormToAddMode();
  } catch (error) {
    showFormMessage(`Gagal menambahkan: ${error.message}`, true);
  }
}

async function updateProduct(productId, updatedTitle, updatedPrice, productElement) {
  try {
    const response = await fetch(`${API_BASE}/${productId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: updatedTitle.trim(), price: Number(updatedPrice) })
    });
    if (!response.ok) throw new Error(`Update gagal: ${response.status}`);
    const updatedProduct = await response.json();
    if (productElement) updateProductElementInUI(productElement, updatedProduct);
    else {
      const elem = document.querySelector(`.product-item[data-product-id="${productId}"]`);
      if (elem) updateProductElementInUI(elem, updatedProduct);
    }
    showFormMessage(`✏️ Produk "${updatedProduct.title}" berhasil diperbarui`, false, 2000);
    resetFormToAddMode();
  } catch (error) {
    showFormMessage(`Gagal update: ${error.message}`, true);
  }
}

async function handleDeleteProduct(productId, productElement) {
  if (!confirm(`Yakin ingin menghapus produk ID: ${productId}?`)) return;
  try {
    const response = await fetch(`${API_BASE}/${productId}`, { method: 'DELETE' });
    if (!response.ok) throw new Error(`Delete gagal: ${response.status}`);
    const result = await response.json();
    if (result.isDeleted === true || result.id === productId) {
      if (productElement && productElement.remove) productElement.remove();
      else {
        const elem = document.querySelector(`.product-item[data-product-id="${productId}"]`);
        if (elem) elem.remove();
      }
      showFormMessage(`🗑️ Produk berhasil dihapus.`, false, 1800);
      if (currentEditId === productId) resetFormToAddMode();
      if (productGrid.children.length === 0) {
        productGrid.innerHTML = '<div class="empty-state">📭 Belum ada produk. Tambahkan produk baru!</div>';
      }
    } else throw new Error('Respons delete tidak valid');
  } catch (error) {
    showFormMessage(`Gagal hapus: ${error.message}`, true);
  }
}

function handleEditProduct(id, currentName, currentPrice, productElement) {
  productNameInput.value = currentName;
  productPriceInput.value = currentPrice;
  currentEditId = id;
  currentEditProductElement = productElement;
  submitBtn.innerHTML = '✏️ Update Produk';
  submitBtn.classList.remove('primary');
  submitBtn.classList.add('warning');
  document.querySelector('.form-card').scrollIntoView({ behavior: 'smooth', block: 'center' });
  showFormMessage(`Mode EDIT: ubah data produk ID ${id}`, false, 2500);
}

async function onSubmitHandler(event) {
  event.preventDefault();
  const name = productNameInput.value.trim();
  const priceRaw = productPriceInput.value.trim();
  if (name === '') return showFormMessage('❌ Nama produk tidak boleh kosong!', true);
  if (priceRaw === '') return showFormMessage('❌ Harga tidak boleh kosong!', true);
  const priceNum = Number(priceRaw);
  if (isNaN(priceNum) || priceNum <= 0) return showFormMessage('❌ Harga harus angka positif!', true);

  if (currentEditId !== null) {
    if (!currentEditProductElement || !document.body.contains(currentEditProductElement)) {
      const found = document.querySelector(`.product-item[data-product-id="${currentEditId}"]`);
      if (found) currentEditProductElement = found;
      else {
        showFormMessage('⚠️ Produk yang diedit tidak ditemukan.', true);
        resetFormToAddMode();
        return;
      }
    }
    await updateProduct(currentEditId, name, priceNum, currentEditProductElement);
  } else {
    await addProduct(name, priceNum);
  }
}

function cancelEdit() {
  if (currentEditId !== null) {
    resetFormToAddMode();
    showFormMessage('Mode edit dibatalkan.', false, 1500);
  } else {
    productNameInput.value = '';
    productPriceInput.value = '';
    showFormMessage('Form telah dibersihkan.', false, 1200);
  }
}

function init() {
  fetchAndDisplayProducts();
  productForm.addEventListener('submit', onSubmitHandler);
  cancelEditBtn.addEventListener('click', cancelEdit);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();