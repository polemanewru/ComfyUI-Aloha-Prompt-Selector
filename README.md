# 🌺 Aloha Prompt Selector for ComfyUI

Elastyczny pakiet węzłów (custom nodes) dla **ComfyUI** służący do sprawnego zarządzania, wybierania i pobierania promptów z list tekstowych lub plików zewnętrznych.

---

## 🚀 Węzły zawarte w pakiecie

### 1. **Aloha Prompt Selector 🌺** (`AlohaPromptSelector`)
Wybiega pojedynczy prompt z wielolinijkowej listy wg wybranego trybu.

* **Parametry wejściowe**:
  * `prompts_text`: Wielolinijkowe pole tekstowe z listą promptów (jeden prompt w nowej linii).
  * `mode`: Tryb wyboru (`sequential` - sekwencyjnie, `random` - losowo, `fixed_index` - stały indeks).
  * `index`: Indeks promptu do wybrania.
  * `seed`: Seed dla wyboru losowego.
  * `strip_whitespace`: Automatyczne usuwanie zbędnych spacji z początku i końca linii.
  * `ignore_comments`: Ignorowanie linii zaczynających się od `#` oraz `//`.
  * `file_path` *(opcjonalnie)*: Ścieżka do pliku `.txt` z promptami.
* **Wyjścia**:
  * `selected_prompt` (`STRING`): Wybrany tekst promptu.
  * `selected_index` (`INT`): Indeks wybranego promptu.
  * `total_prompts` (`INT`): Całkowita liczba poprawnych promptów na liście.
  * `all_prompts_formatted` (`STRING`): Sformatowana lista wszystkich wyczyszczonych promptów.

---

### 2. **Aloha Prompt Batch Selector 🌺** (`AlohaPromptBatchSelector`)
Wybiera paczkę (batch) kilku promptów naraz od podanego indeksu i łączy je wybranym separatorem.

---

## 🛠️ Instalacja Lokalna

### Metoda 1: Ręczne skopiowanie katalogu
Skopiuj cały folder z niniejszym pluginem do katalogu `custom_nodes` Twojej instalacji ComfyUI:
```bash
# Przykład ścieżki:
ComfyUI/custom_nodes/ComfyUI-Aloha-Prompt-Selector
```

### Metoda 2: Pobranie z GitHub (Git Clone)
W katalogu `ComfyUI/custom_nodes/` wykonaj:
```bash
git clone https://github.com/aloha-plugins/ComfyUI-Aloha-Prompt-Selector.git
```
Następnie zrestartuj aplikację ComfyUI.

---

## 📦 Publikacja w Rejestrze ComfyUI & ComfyUI Manager

Aby udostępnić ten plugin wszystkim użytkownikom ComfyUI na świecie, wykonaj następujące kroki:

### Krok 1: Utworzenie repozytorium GitHub
1. Zainicjuj repozytorium Git w folderze pluginu:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of Aloha Prompt Selector"
   ```
2. Stwórz publiczne repozytorium na GitHubie (np. `ComfyUI-Aloha-Prompt-Selector`) i wrzuć kod:
   ```bash
   git remote add origin https://github.com/TWOJA_NAZWA/ComfyUI-Aloha-Prompt-Selector.git
   git branch -M main
   git push -u origin main
   ```

### Krok 2: Rejestracja w Comfy Registry (`comfy-cli`)
Zainstaluj narzędzie `comfy-cli` i opublikuj węzeł:
```bash
pip install comfy-cli
comfy node publish
```

### Krok 3: Zgłoszenie do ComfyUI Manager
Aby Twój node wyszukiwał się w interfejsie **ComfyUI Manager**:
1. Wejdź na repozytorium [ltdrdata/ComfyUI-Manager](https://github.com/ltdrdata/ComfyUI-Manager).
2. Zgłoś Pull Request lub Issue z prośbą o dodanie Twojego repozytorium do pliku `custom-node-list.json`.

---

## 📄 Licencja
MIT
