import { app } from "../../../scripts/app.js";

// Utility to generate color with alpha transparency
const getColorWithAlpha = (colorStr, alpha) => {
    if (!colorStr) return `rgba(50, 94, 61, ${alpha})`;
    if (colorStr.startsWith("#")) {
        let hex = colorStr.slice(1);
        if (hex.length === 3) hex = hex.split("").map(c => c + c).join("");
        if (hex.length === 6) {
            const r = parseInt(hex.slice(0, 2), 16);
            const g = parseInt(hex.slice(2, 4), 16);
            const b = parseInt(hex.slice(4, 6), 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        }
    }
    return colorStr;
};

// Aloha Prompt Selector Extension for ComfyUI
app.registerExtension({
    name: "Aloha.PromptSelector",

    nodeCreated(node) {
        if (node.comfyClass !== "alohaPS") return;

        // Initial Node dimensions setup
        node.setSize([400, 450]);

        // Internal state
        node.alohaData = {
            settings: {
                active_color: "#325e3d",
                inactive_color: "#2c2c2c",
                text_color: "#ffffff"
            },
            categories: [
                { id: "cat_1", name: "General" }
            ],
            buttons: []
        };
        node.selectedCategory = "cat_1";
        node.editingId = null;
        let draggedBtnId = null;
        let draggedCatId = null;

        // Data Normalization Helper
        const normalizeData = () => {
            if (!node.alohaData.categories || !Array.isArray(node.alohaData.categories) || node.alohaData.categories.length === 0) {
                node.alohaData.categories = [{ id: "cat_default", name: "General" }];
            }
            const firstCatId = node.alohaData.categories[0].id;

            if (!Array.isArray(node.alohaData.buttons)) {
                node.alohaData.buttons = [];
            }

            // Ensure every button has a category_id and active state
            node.alohaData.buttons.forEach(btn => {
                if (!btn.category_id) {
                    btn.category_id = firstCatId;
                }
                if (btn.active === undefined) {
                    btn.active = false;
                }
            });

            // Ensure selected_category is synchronized and valid
            if (node.alohaData.selected_category) {
                const exists = node.alohaData.categories.some(c => c.id === node.alohaData.selected_category);
                if (exists) {
                    node.selectedCategory = node.alohaData.selected_category;
                } else {
                    node.selectedCategory = firstCatId;
                    node.alohaData.selected_category = firstCatId;
                }
            } else {
                const exists = node.alohaData.categories.some(c => c.id === node.selectedCategory);
                if (exists) {
                    node.alohaData.selected_category = node.selectedCategory;
                } else {
                    node.selectedCategory = firstCatId;
                    node.alohaData.selected_category = firstCatId;
                }
            }
        };

        // Create Main Container Element
        const container = document.createElement("div");
        container.className = "aloha-container";
        container.style.cssText = `
            width: 100%;
            height: 100%;
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding: 10px;
            box-sizing: border-box;
            background: #1a1a1a;
            color: #eee;
            font-family: system-ui, -apple-system, sans-serif;
            font-size: 13px;
            border-radius: 6px;
            overflow-y: auto;
        `;

        // Render UI
        const renderUI = () => {
            container.innerHTML = "";
            normalizeData();

            const activeColor = (node.alohaData && node.alohaData.settings && node.alohaData.settings.active_color) || "#325e3d";

            // Hidden File Input for Import
            const fileInput = document.createElement("input");
            fileInput.type = "file";
            fileInput.accept = ".json";
            fileInput.style.display = "none";
            fileInput.onchange = async (e) => {
                const file = e.target.files[0];
                if (!file) return;

                const reader = new FileReader();
                reader.onload = async (event) => {
                    try {
                        const importedData = JSON.parse(event.target.result);
                        if (importedData && typeof importedData === "object") {
                            node.alohaData = {
                                settings: importedData.settings || {
                                    active_color: "#325e3d",
                                    inactive_color: "#2c2c2c",
                                    text_color: "#ffffff"
                                },
                                categories: Array.isArray(importedData.categories) ? importedData.categories : [],
                                buttons: Array.isArray(importedData.buttons) ? importedData.buttons : []
                            };
                            node.editingId = null;
                            normalizeData();
                            await saveServerConfig();
                            renderUI();
                        } else {
                            alert("[AlohaPS] Invalid JSON file format!");
                        }
                    } catch (err) {
                        console.error("[AlohaPS] Error reading JSON file:", err);
                        alert("[AlohaPS] Error parsing JSON file: " + err.message);
                    }
                };
                reader.readAsText(file);
                fileInput.value = "";
            };

            // 1. Header Container
            const header = document.createElement("div");
            header.style.cssText = `
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding-bottom: 6px;
                border-bottom: 1px solid #333;
                flex-shrink: 0;
            `;

            const titleLabel = document.createElement("span");
            titleLabel.innerText = "✿ Aloha Prompts";
            titleLabel.style.cssText = "font-weight: bold; color: #ffab91; font-size: 14px;";

            // Action Buttons Group (Add Category, Add Prompt, Import, Export)
            const btnGroup = document.createElement("div");
            btnGroup.style.cssText = "display: flex; gap: 4px; align-items: center;";

            // Add Category Button
            const addCategoryBtn = document.createElement("button");
            addCategoryBtn.innerHTML = "➕ ADD CATEGORY";
            addCategoryBtn.title = "Add New Category";
            addCategoryBtn.style.cssText = `
                background: #2a2a2a;
                color: #ddd;
                border: 1px solid #444;
                padding: 4px 8px;
                border-radius: 4px;
                cursor: pointer;
                font-weight: 500;
                font-size: 10px;
                transition: background 0.2s;
            `;
            addCategoryBtn.onmouseover = () => addCategoryBtn.style.background = "#3a3a3a";
            addCategoryBtn.onmouseout = () => addCategoryBtn.style.background = "#2a2a2a";
            addCategoryBtn.onclick = async (e) => {
                e.stopPropagation();
                const name = prompt("Enter new category name:", "New Category");
                if (name && name.trim()) {
                    const newId = "cat_" + Date.now();
                    node.alohaData.categories.push({
                        id: newId,
                        name: name.trim()
                    });
                    node.selectedCategory = newId;
                    await saveServerConfig();
                    renderUI();
                }
            };

            // Add Prompt Button (Colored with active_color from JSON)
            const addPromptBtn = document.createElement("button");
            addPromptBtn.innerHTML = "➕ ADD PROMPT";
            addPromptBtn.title = "Add New Prompt to Current Category";
            addPromptBtn.style.cssText = `
                background: ${activeColor};
                color: white;
                border: none;
                padding: 4px 8px;
                border-radius: 4px;
                cursor: pointer;
                font-weight: bold;
                font-size: 10px;
                transition: opacity 0.2s;
            `;
            addPromptBtn.onmouseover = () => addPromptBtn.style.opacity = "0.85";
            addPromptBtn.onmouseout = () => addPromptBtn.style.opacity = "1";
            addPromptBtn.onclick = async (e) => {
                e.stopPropagation();
                const newId = "btn_" + Date.now();
                node.alohaData.buttons.push({
                    id: newId,
                    category_id: node.selectedCategory,
                    title: "New Prompt",
                    prompt: "Type prompt here...",
                    active: false
                });
                node.editingId = newId;
                await saveServerConfig();
                renderUI();
            };

            // Import Button (Monochrome SVG Upload Icon)
            const importBtn = document.createElement("button");
            importBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`;
            importBtn.title = "Import JSON";
            importBtn.style.cssText = `
                background: #2a2a2a;
                color: #ccc;
                border: 1px solid #444;
                padding: 3px 6px;
                border-radius: 4px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: background 0.2s, border-color 0.2s;
            `;
            importBtn.onmouseover = () => {
                importBtn.style.background = "#3a3a3a";
                importBtn.style.borderColor = "#666";
            };
            importBtn.onmouseout = () => {
                importBtn.style.background = "#2a2a2a";
                importBtn.style.borderColor = "#444";
            };
            importBtn.onclick = (e) => {
                e.stopPropagation();
                fileInput.click();
            };

            // Export Button (Monochrome SVG Download Icon)
            const exportBtn = document.createElement("button");
            exportBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
            exportBtn.title = "Export JSON";
            exportBtn.style.cssText = `
                background: #2a2a2a;
                color: #ccc;
                border: 1px solid #444;
                padding: 3px 6px;
                border-radius: 4px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: background 0.2s, border-color 0.2s;
            `;
            exportBtn.onmouseover = () => {
                exportBtn.style.background = "#3a3a3a";
                exportBtn.style.borderColor = "#666";
            };
            exportBtn.onmouseout = () => {
                exportBtn.style.background = "#2a2a2a";
                exportBtn.style.borderColor = "#444";
            };
            exportBtn.onclick = (e) => {
                e.stopPropagation();
                try {
                    const jsonStr = JSON.stringify(node.alohaData, null, 2);
                    const blob = new Blob([jsonStr], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "alohaPromptSelector.json";
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                } catch (err) {
                    console.error("[AlohaPS] Export error:", err);
                }
            };

            btnGroup.appendChild(addCategoryBtn);
            btnGroup.appendChild(addPromptBtn);
            btnGroup.appendChild(importBtn);
            btnGroup.appendChild(exportBtn);

            header.appendChild(titleLabel);
            header.appendChild(btnGroup);
            container.appendChild(fileInput);
            container.appendChild(header);

            // 2. Categories Row (Above prompts)
            const categoriesRow = document.createElement("div");
            categoriesRow.style.cssText = `
                display: flex;
                gap: 4px;
                overflow-x: auto;
                padding-bottom: 4px;
                border-bottom: 1px solid #292929;
                flex-shrink: 0;
                align-items: center;
            `;

            node.alohaData.categories.forEach((cat) => {
                const isSelected = (cat.id === node.selectedCategory);
                const hasActivePrompts = node.alohaData.buttons.some(b => b.category_id === cat.id && b.active);

                let bg, border, textColor, fontWeight;
                if (isSelected) {
                    bg = getColorWithAlpha(activeColor, 1.0); // 100% alpha
                    border = `1px solid ${activeColor}`;
                    textColor = "#ffffff";
                    fontWeight = "bold";
                } else if (hasActivePrompts) {
                    bg = getColorWithAlpha(activeColor, 0.5); // 50% alpha
                    border = `1px solid ${getColorWithAlpha(activeColor, 0.7)}`;
                    textColor = "#ffffff";
                    fontWeight = "normal";
                } else {
                    bg = "#252525";
                    border = "1px solid #383838";
                    textColor = "#aaaaaa";
                    fontWeight = "normal";
                }

                const catTab = document.createElement("div");
                catTab.style.cssText = `
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    background: ${bg};
                    border: ${border};
                    color: ${textColor};
                    font-weight: ${fontWeight};
                    padding: 4px 8px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 11px;
                    white-space: nowrap;
                    transition: background 0.2s, border-color 0.2s, box-shadow 0.2s;
                `;

                // Category Drag Handle (Hamburger Icon)
                const catDragHandle = document.createElement("span");
                catDragHandle.className = "aloha-cat-drag-handle";
                catDragHandle.innerHTML = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`;
                catDragHandle.title = "Drag to reorder category";
                catDragHandle.style.cssText = `
                    cursor: grab;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #888;
                    margin-right: 1px;
                    user-select: none;
                    transition: color 0.2s;
                    flex-shrink: 0;
                `;
                catDragHandle.onmouseover = () => catDragHandle.style.color = "#ffab91";
                catDragHandle.onmouseout = () => catDragHandle.style.color = "#888";
                catDragHandle.onmousedown = (e) => e.stopPropagation();

                // Drag & Drop handlers on category tabs (for prompt placement & category reordering)
                catTab.draggable = true;
                catTab.ondragstart = (e) => {
                    e.stopPropagation();
                    draggedCatId = cat.id;
                    draggedBtnId = null;
                    e.dataTransfer.setData("text/plain", cat.id);
                    e.dataTransfer.effectAllowed = "move";
                    setTimeout(() => {
                        catTab.style.opacity = "0.4";
                    }, 0);
                };
                catTab.ondragend = (e) => {
                    e.stopPropagation();
                    catTab.style.opacity = "1";
                    draggedCatId = null;
                    renderUI();
                };
                catTab.ondragover = (e) => {
                    e.preventDefault();
                    if (draggedBtnId) {
                        catTab.style.borderColor = "#ffab91";
                        catTab.style.boxShadow = "0 0 6px rgba(255, 171, 145, 0.6)";
                    } else if (draggedCatId && draggedCatId !== cat.id) {
                        const rect = catTab.getBoundingClientRect();
                        const midpoint = rect.left + rect.width / 2;
                        if (e.clientX < midpoint) {
                            catTab.style.borderLeft = "3px solid #ffab91";
                            catTab.style.borderRight = border;
                        } else {
                            catTab.style.borderRight = "3px solid #ffab91";
                            catTab.style.borderLeft = border;
                        }
                    }
                };
                catTab.ondragleave = () => {
                    catTab.style.border = border;
                    catTab.style.boxShadow = "none";
                };
                catTab.ondrop = async (e) => {
                    e.preventDefault();
                    catTab.style.border = border;
                    catTab.style.boxShadow = "none";

                    if (draggedBtnId) {
                        const targetBtn = node.alohaData.buttons.find(b => b.id === draggedBtnId);
                        if (targetBtn && targetBtn.category_id !== cat.id) {
                            targetBtn.category_id = cat.id;
                            draggedBtnId = null;
                            await saveServerConfig();
                            renderUI();
                        }
                    } else if (draggedCatId && draggedCatId !== cat.id) {
                        const draggedIdx = node.alohaData.categories.findIndex(c => c.id === draggedCatId);
                        if (draggedIdx === -1) return;

                        const [movedCat] = node.alohaData.categories.splice(draggedIdx, 1);
                        const targetIdx = node.alohaData.categories.findIndex(c => c.id === cat.id);
                        const rect = catTab.getBoundingClientRect();
                        const midpoint = rect.left + rect.width / 2;

                        let insertIdx = (e.clientX < midpoint) ? targetIdx : targetIdx + 1;
                        if (insertIdx < 0) insertIdx = 0;

                        node.alohaData.categories.splice(insertIdx, 0, movedCat);
                        draggedCatId = null;

                        await saveServerConfig();
                        renderUI();
                    }
                };

                const nameSpan = document.createElement("span");
                nameSpan.innerText = cat.name;
                nameSpan.onclick = async (e) => {
                    e.stopPropagation();
                    node.selectedCategory = cat.id;
                    await saveServerConfig();
                    renderUI();
                };

                catTab.appendChild(catDragHandle);
                catTab.appendChild(nameSpan);

                // Edit category name button
                const editCatBtn = document.createElement("span");
                editCatBtn.innerText = "✏️";
                editCatBtn.title = "Rename Category";
                editCatBtn.style.cssText = "font-size: 9px; opacity: 0.6; cursor: pointer;";
                editCatBtn.onmouseover = () => editCatBtn.style.opacity = "1";
                editCatBtn.onmouseout = () => editCatBtn.style.opacity = "0.6";
                editCatBtn.onclick = async (e) => {
                    e.stopPropagation();
                    const newName = prompt("Rename Category:", cat.name);
                    if (newName && newName.trim()) {
                        cat.name = newName.trim();
                        await saveServerConfig();
                        renderUI();
                    }
                };
                catTab.appendChild(editCatBtn);

                // Delete category button if > 1 category
                if (node.alohaData.categories.length > 1) {
                    const delCatBtn = document.createElement("span");
                    delCatBtn.innerText = "×";
                    delCatBtn.title = "Delete Category";
                    delCatBtn.style.cssText = "font-size: 12px; opacity: 0.6; cursor: pointer; font-weight: bold; margin-left: 2px;";
                    delCatBtn.onmouseover = () => delCatBtn.style.opacity = "1";
                    delCatBtn.onmouseout = () => delCatBtn.style.opacity = "0.6";
                    delCatBtn.onclick = async (e) => {
                        e.stopPropagation();
                        if (confirm(`Delete category "${cat.name}" and its prompts?`)) {
                            node.alohaData.categories = node.alohaData.categories.filter(c => c.id !== cat.id);
                            node.alohaData.buttons = node.alohaData.buttons.filter(b => b.category_id !== cat.id);
                            if (node.selectedCategory === cat.id) {
                                node.selectedCategory = node.alohaData.categories[0]?.id || "cat_default";
                            }
                            await saveServerConfig();
                            renderUI();
                        }
                    };
                    catTab.appendChild(delCatBtn);
                }

                categoriesRow.appendChild(catTab);
            });

            container.appendChild(categoriesRow);

            // 3. List of Prompt Buttons for currently selected category
            const list = document.createElement("div");
            list.style.cssText = `
                display: flex;
                flex-direction: column;
                gap: 6px;
                flex-grow: 1;
                min-height: 100px;
            `;

            list.ondragover = (e) => {
                e.preventDefault();
            };
            list.ondrop = async (e) => {
                if (e.target !== list && !list.contains(e.target)) return;
                // If dropped directly into list container area
                if (draggedBtnId) {
                    const movedBtn = node.alohaData.buttons.find(b => b.id === draggedBtnId);
                    if (movedBtn && movedBtn.category_id !== node.selectedCategory) {
                        movedBtn.category_id = node.selectedCategory;
                        draggedBtnId = null;
                        await saveServerConfig();
                        renderUI();
                    }
                }
            };

            const filteredButtons = node.alohaData.buttons.filter(b => b.category_id === node.selectedCategory);

            if (filteredButtons.length === 0) {
                const emptyMsg = document.createElement("div");
                emptyMsg.innerText = "No prompts in this category. Click 'ADD PROMPT' to create one.";
                emptyMsg.style.cssText = "color: #888; font-style: italic; text-align: center; margin-top: 20px; padding: 20px 0;";
                list.appendChild(emptyMsg);
            } else {
                filteredButtons.forEach((btn) => {
                    const isEditing = node.editingId === btn.id;

                    const itemRow = document.createElement("div");
                    itemRow.style.cssText = `
                        display: flex;
                        flex-direction: column;
                        background: ${btn.active ? "#2e3b4e" : "#252525"};
                        border: 1px solid ${btn.active ? "#4a90e2" : "#383838"};
                        border-radius: 5px;
                        padding: 6px 8px;
                        gap: 6px;
                        transition: border 0.2s, background 0.2s;
                    `;

                    // Drag & Drop target handlers for reordering buttons
                    itemRow.ondragover = (e) => {
                        e.preventDefault();
                        if (!draggedBtnId || draggedBtnId === btn.id) return;
                        const rect = itemRow.getBoundingClientRect();
                        const midpoint = rect.top + rect.height / 2;
                        if (e.clientY < midpoint) {
                            itemRow.style.borderTop = "2px solid #ffab91";
                            itemRow.style.borderBottom = btn.active ? "1px solid #4a90e2" : "1px solid #383838";
                        } else {
                            itemRow.style.borderBottom = "2px solid #ffab91";
                            itemRow.style.borderTop = btn.active ? "1px solid #4a90e2" : "1px solid #383838";
                        }
                    };
                    itemRow.ondragleave = () => {
                        itemRow.style.borderTop = btn.active ? "1px solid #4a90e2" : "1px solid #383838";
                        itemRow.style.borderBottom = btn.active ? "1px solid #4a90e2" : "1px solid #383838";
                    };
                    itemRow.ondrop = async (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        itemRow.style.borderTop = btn.active ? "1px solid #4a90e2" : "1px solid #383838";
                        itemRow.style.borderBottom = btn.active ? "1px solid #4a90e2" : "1px solid #383838";

                        if (!draggedBtnId || draggedBtnId === btn.id) return;

                        const draggedIdx = node.alohaData.buttons.findIndex(b => b.id === draggedBtnId);
                        if (draggedIdx === -1) return;

                        const [movedBtn] = node.alohaData.buttons.splice(draggedIdx, 1);
                        movedBtn.category_id = node.selectedCategory;

                        const targetIdx = node.alohaData.buttons.findIndex(b => b.id === btn.id);
                        const rect = itemRow.getBoundingClientRect();
                        const midpoint = rect.top + rect.height / 2;

                        let insertIdx = (e.clientY < midpoint) ? targetIdx : targetIdx + 1;
                        if (insertIdx < 0) insertIdx = 0;

                        node.alohaData.buttons.splice(insertIdx, 0, movedBtn);
                        draggedBtnId = null;

                        await saveServerConfig();
                        renderUI();
                    };

                    // Main Row Bar
                    const rowBar = document.createElement("div");
                    rowBar.style.cssText = "display: flex; align-items: center; justify-content: space-between; gap: 6px;";

                    // Drag Handle (Hamburger Icon)
                    const dragHandle = document.createElement("span");
                    dragHandle.className = "aloha-drag-handle";
                    dragHandle.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`;
                    dragHandle.title = "Drag to reorder or move to category";
                    dragHandle.style.cssText = `
                        cursor: grab;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: #777;
                        padding: 2px 4px;
                        user-select: none;
                        transition: color 0.2s;
                        flex-shrink: 0;
                    `;
                    dragHandle.onmouseover = () => dragHandle.style.color = "#ffab91";
                    dragHandle.onmouseout = () => dragHandle.style.color = "#777";

                    // Drag & Drop source handlers on the hamburger icon only
                    dragHandle.draggable = true;
                    dragHandle.ondragstart = (e) => {
                        e.stopPropagation();
                        draggedBtnId = btn.id;
                        e.dataTransfer.setData("text/plain", btn.id);
                        e.dataTransfer.effectAllowed = "move";
                        setTimeout(() => {
                            itemRow.style.opacity = "0.4";
                        }, 0);
                    };
                    dragHandle.ondragend = (e) => {
                        e.stopPropagation();
                        itemRow.style.opacity = "1";
                        draggedBtnId = null;
                        renderUI();
                    };

                    // Title Toggle Button
                    const toggleBtn = document.createElement("button");
                    toggleBtn.innerText = btn.title || "Untitled";
                    toggleBtn.style.cssText = `
                        flex-grow: 1;
                        text-align: left;
                        background: ${btn.active ? activeColor : "#3a3a3a"};
                        color: ${btn.active ? "#ffffff" : "#cccccc"};
                        border: none;
                        padding: 6px 10px;
                        border-radius: 4px;
                        cursor: pointer;
                        font-weight: ${btn.active ? "bold" : "normal"};
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                    `;
                    toggleBtn.onclick = async (e) => {
                        e.stopPropagation();
                        btn.active = !btn.active;
                        await saveServerConfig();
                        renderUI();
                    };

                    // Action Buttons (Edit & Remove)
                    const actions = document.createElement("div");
                    actions.style.cssText = "display: flex; gap: 4px;";

                    const editIconBtn = document.createElement("button");
                    editIconBtn.innerHTML = "✏️";
                    editIconBtn.title = "Edit Prompt";
                    editIconBtn.style.cssText = `
                        background: #444;
                        border: none;
                        color: #fff;
                        padding: 4px 6px;
                        border-radius: 4px;
                        cursor: pointer;
                    `;
                    editIconBtn.onclick = (e) => {
                        e.stopPropagation();
                        node.editingId = isEditing ? null : btn.id;
                        renderUI();
                    };

                    const removeIconBtn = document.createElement("button");
                    removeIconBtn.innerHTML = "🗑️";
                    removeIconBtn.title = "Delete Button";
                    removeIconBtn.style.cssText = `
                        background: #5a2525;
                        border: none;
                        color: #fff;
                        padding: 4px 6px;
                        border-radius: 4px;
                        cursor: pointer;
                    `;
                    removeIconBtn.onclick = async (e) => {
                        e.stopPropagation();
                        node.alohaData.buttons = node.alohaData.buttons.filter(b => b.id !== btn.id);
                        if (node.editingId === btn.id) node.editingId = null;
                        await saveServerConfig();
                        renderUI();
                    };

                    actions.appendChild(editIconBtn);
                    actions.appendChild(removeIconBtn);

                    rowBar.appendChild(dragHandle);
                    rowBar.appendChild(toggleBtn);
                    rowBar.appendChild(actions);
                    itemRow.appendChild(rowBar);

                    // Inline Editor if editing
                    if (isEditing) {
                        const editorArea = document.createElement("div");
                        editorArea.className = "aloha-editor-area";
                        editorArea.style.cssText = `
                            display: flex;
                            flex-direction: column;
                            gap: 6px;
                            margin-top: 4px;
                            padding-top: 6px;
                            border-top: 1px dashed #444;
                        `;
                        editorArea.ondragstart = (e) => e.stopPropagation();

                        const titleInput = document.createElement("input");
                        titleInput.type = "text";
                        titleInput.value = btn.title || "";
                        titleInput.placeholder = "Button title...";
                        titleInput.style.cssText = `
                            background: #181818;
                            color: #fff;
                            border: 1px solid #555;
                            padding: 6px 8px;
                            border-radius: 4px;
                            font-size: 12px;
                        `;
                        titleInput.oninput = () => {
                            btn.title = titleInput.value;
                        };

                        const promptTextarea = document.createElement("textarea");
                        promptTextarea.rows = 6;
                        promptTextarea.value = btn.prompt || "";
                        promptTextarea.placeholder = "Type multiline prompt...";
                        promptTextarea.style.cssText = `
                            background: #181818;
                            color: #fff;
                            border: 1px solid #555;
                            padding: 8px;
                            border-radius: 4px;
                            resize: vertical;
                            font-family: monospace;
                            font-size: 11px;
                            min-height: 120px;
                            line-height: 1.4;
                            box-sizing: border-box;
                        `;

                        const adjustTextareaHeight = () => {
                            promptTextarea.style.height = "auto";
                            promptTextarea.style.height = Math.max(120, promptTextarea.scrollHeight + 4) + "px";
                        };

                        promptTextarea.oninput = () => {
                            btn.prompt = promptTextarea.value;
                            adjustTextareaHeight();
                        };

                        // Prevent LiteGraph canvas from hijacking input clicks & keypresses
                        const stopEvents = (e) => e.stopPropagation();
                        ["mousedown", "mouseup", "pointerdown", "pointerup", "click", "dblclick", "keydown", "keyup", "contextmenu"].forEach(evt => {
                            titleInput.addEventListener(evt, stopEvents);
                            promptTextarea.addEventListener(evt, stopEvents);
                        });

                        const saveBtn = document.createElement("button");
                        saveBtn.innerHTML = "💾 Save";
                        saveBtn.style.cssText = `
                            background: #2e7d32;
                            color: white;
                            border: none;
                            padding: 6px;
                            border-radius: 4px;
                            cursor: pointer;
                            font-weight: bold;
                        `;
                        saveBtn.onclick = async (e) => {
                            e.stopPropagation();
                            btn.title = titleInput.value.trim() || "Untitled";
                            btn.prompt = promptTextarea.value;
                            node.editingId = null;
                            await saveServerConfig();
                            renderUI();
                        };

                        editorArea.appendChild(titleInput);
                        editorArea.appendChild(promptTextarea);
                        editorArea.appendChild(saveBtn);
                        itemRow.appendChild(editorArea);

                        setTimeout(adjustTextareaHeight, 0);
                    }

                    list.appendChild(itemRow);
                });
            }

            container.appendChild(list);
        };

        // Server interaction functions
        const loadServerConfig = async () => {
            try {
                const res = await fetch('/aloha_ps/config');
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.buttons)) {
                        node.alohaData = data;
                        normalizeData();
                        renderUI();
                    }
                }
            } catch (err) {
                console.error("[AlohaPS] Error fetching config:", err);
            }
        };

        const saveServerConfig = async () => {
            try {
                node.alohaData.selected_category = node.selectedCategory;
                await fetch('/aloha_ps/config', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(node.alohaData)
                });
                if (app.graph) {
                    app.graph.setDirtyCanvas(true, true);
                }
            } catch (err) {
                console.error("[AlohaPS] Error saving config:", err);
            }
        };

        // Initial render
        renderUI();

        // Register DOM Widget inside LiteGraph node
        if (typeof node.addDOMWidget === "function") {
            node.addDOMWidget("aloha_ps_widget", "custom", container, {
                getValue() {
                    node.alohaData.selected_category = node.selectedCategory;
                    return node.alohaData;
                },
                setValue(v) {
                    if (v) {
                        node.alohaData = v;
                        normalizeData();
                        renderUI();
                    }
                },
                get minHeight() {
                    return 380;
                }
            });
        } else {
            // Fallback for custom canvas widget mounting if addDOMWidget is unavailable
            node.addCustomWidget({
                name: "aloha_ps_widget",
                type: "custom",
                element: container,
                draw(ctx, node, widget_width, y, widget_height) {
                    if (!container.parentElement) {
                        ctx.canvas.parentElement.appendChild(container);
                    }
                    const transform = ctx.getTransform();
                    const scale = transform.a;
                    const x = transform.e + node.pos[0] * scale;
                    const widgetY = transform.f + (node.pos[1] + y) * scale;
                    container.style.position = "absolute";
                    container.style.left = `${x + 10 * scale}px`;
                    container.style.top = `${widgetY}px`;
                    container.style.width = `${(widget_width - 20) * scale}px`;
                    container.style.height = `${(widget_height || 380) * scale}px`;
                    container.style.transformOrigin = "top left";
                    container.style.zIndex = "1000";
                },
                computeSize(width) {
                    return [width, 380];
                }
            });
        }

        // Fetch config from server in background
        loadServerConfig();

        // Handle resizing bounds
        node.onResize = function (size) {
            if (size[0] < 360) size[0] = 360;
            if (size[1] < 380) size[1] = 380;
        };
    }
});


