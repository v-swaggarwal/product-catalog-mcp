const collectionUrl = "/api/data/products";
const rows = document.querySelector("#product-rows");
const empty = document.querySelector("#empty");
const statusText = document.querySelector("#status");
const search = document.querySelector("#search");
const editor = document.querySelector("#editor");
const form = document.querySelector("#product-form");
const recordId = document.querySelector("#record-id");
let products = [];

function productPayload(source) {
  return {
    productId: String(source.productId ?? source.id ?? "").trim(),
    name: String(source.name ?? "").trim(),
    description: String(source.description ?? "").trim(),
    price: Number(source.price),
    category: String(source.category ?? "").trim(),
    sku: String(source.sku ?? "").trim(),
    stock: Number(source.stock ?? 0),
    status: String(source.status ?? "Active").trim(),
    manufacturer: String(source.manufacturer ?? "").trim()
  };
}

async function request(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `${response.status} ${response.statusText}`);
  }
  return response.status === 204 ? null : response.json();
}

async function loadProducts() {
  statusText.textContent = "Loading products...";
  try {
    const data = await request(collectionUrl);
    products = Array.isArray(data) ? data : data.items ?? [];
    render();
  } catch (error) {
    statusText.textContent = `Load failed: ${error.message}`;
  }
}

function render() {
  const needle = search.value.trim().toLowerCase();
  const visible = products.filter((product) =>
    Object.values(product).some((value) => String(value).toLowerCase().includes(needle))
  );

  rows.replaceChildren(...visible.map((product) => {
    const row = document.createElement("tr");
    const values = [
      product.productId,
      product.name,
      product.description,
      product.category,
      Number(product.price).toLocaleString(undefined, { style: "currency", currency: "USD" }),
      product.stock,
      product.status
    ];
    values.forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = value ?? "";
      if (index === 4) cell.className = "price";
      row.append(cell);
    });
    const actions = document.createElement("td");
    actions.className = "row-actions";
    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.addEventListener("click", () => openEditor(product));
    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.className = "delete";
    remove.addEventListener("click", () => deleteProduct(product));
    actions.append(edit, remove);
    row.append(actions);
    return row;
  }));

  empty.hidden = visible.length !== 0;
  statusText.textContent = `${visible.length} of ${products.length} products`;
}

function openEditor(product = null) {
  form.reset();
  recordId.value = product?.id ?? "";
  document.querySelector("#editor-title").textContent = product ? "Update product" : "Add product";
  if (product) {
    for (const [key, value] of Object.entries(product)) {
      if (form.elements[key]) form.elements[key].value = value ?? "";
    }
  }
  editor.showModal();
}

async function saveProduct(event) {
  event.preventDefault();
  const payload = productPayload(Object.fromEntries(new FormData(form)));
  if (!payload.productId || !payload.name || !Number.isFinite(payload.price)) return;
  const id = recordId.value;
  try {
    await request(id ? `${collectionUrl}/${id}` : collectionUrl, {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    editor.close();
    await loadProducts();
  } catch (error) {
    alert(`Save failed: ${error.message}`);
  }
}

async function deleteProduct(product) {
  if (!confirm(`Delete ${product.name} (${product.productId})?`)) return;
  try {
    await request(`${collectionUrl}/${product.id}`, { method: "DELETE" });
    await loadProducts();
  } catch (error) {
    alert(`Delete failed: ${error.message}`);
  }
}

async function importExcel(file) {
  const workbook = XLSX.read(await file.arrayBuffer());
  const imported = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
  const existingIds = new Set(products.map((item) => item.productId.toLowerCase()));
  let added = 0;
  for (const row of imported) {
    const payload = productPayload(row);
    if (!payload.productId || !payload.name || existingIds.has(payload.productId.toLowerCase())) continue;
    await request(collectionUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    existingIds.add(payload.productId.toLowerCase());
    added += 1;
  }
  await loadProducts();
  alert(`Imported ${added} new products.`);
}

function exportExcel() {
  const exportRows = products.map(({ id, shard, owner, collection, createdAt, updatedAt, ...product }) => product);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(exportRows), "Products");
  XLSX.writeFile(workbook, "products.xlsx");
}

search.addEventListener("input", render);
document.querySelector("#add-button").addEventListener("click", () => openEditor());
document.querySelector("#close-button").addEventListener("click", () => editor.close());
document.querySelector("#cancel-button").addEventListener("click", () => editor.close());
document.querySelector("#export-button").addEventListener("click", exportExcel);
document.querySelector("#excel-file").addEventListener("change", async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  try {
    await importExcel(file);
  } catch (error) {
    alert(`Import failed: ${error.message}`);
  } finally {
    event.target.value = "";
  }
});
form.addEventListener("submit", saveProduct);

loadProducts();
