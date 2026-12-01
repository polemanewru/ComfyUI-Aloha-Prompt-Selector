import os
import json

PLUGIN_DIR = os.path.dirname(os.path.realpath(__file__))
CONFIG_FILE = os.path.join(PLUGIN_DIR, "alohaPromptSelector.json")

def load_config():
    if os.path.exists(CONFIG_FILE):
        try:
            with open(CONFIG_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            print(f"[AlohaPS] Error loading config file: {e}")
    return {"settings": {}, "buttons": []}

def save_config(data):
    try:
        with open(CONFIG_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        return True
    except Exception as e:
        print(f"[AlohaPS] Error saving config file: {e}")
        return False

# Register REST endpoints for JS Frontend communication if running inside ComfyUI server
try:
    from aiohttp import web
    from server import PromptServer

    @PromptServer.instance.routes.get("/aloha_ps/config")
    async def get_aloha_config(request):
        data = load_config()
        return web.json_response(data)

    @PromptServer.instance.routes.post("/aloha_ps/config")
    async def post_aloha_config(request):
        try:
            data = await request.json()
            if save_config(data):
                return web.json_response({"status": "ok"})
            else:
                return web.json_response({"status": "error", "message": "Failed to save config"}, status=500)
        except Exception as e:
            return web.json_response({"status": "error", "message": str(e)}, status=400)
except Exception as e:
    print(f"[AlohaPS] Note: PromptServer REST API routes not registered ({e}). Normal inside standalone CLI tests.")


class AlohaPS:
    """
    AlohaPS Custom Node
    - No inputs
    - 1 Output: STRING (merged active prompts separated by two blank lines \n\n)
    - Fully managed via interactive JS frontend and alohaPromptSelector.json
    """

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {},
            "hidden": {
                "unique_id": "UNIQUE_ID",
                "extra_pnginfo": "EXTRA_PNGINFO"
            }
        }

    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("prompt",)
    FUNCTION = "get_combined_prompt"
    CATEGORY = "Aloha/Prompt"

    # Force node re-execution on every run so latest state from json is always evaluated
    IS_CHANGED = lambda self, **kwargs: float("nan")

    def get_combined_prompt(self, unique_id=None, extra_pnginfo=None):
        config = load_config()
        buttons = config.get("buttons", [])

        active_prompts = []
        for btn in buttons:
            if btn.get("active", False):
                prompt_text = btn.get("prompt", "").strip()
                if prompt_text:
                    active_prompts.append(prompt_text)

        # Merge all active prompts separated by two newlines (\n\n)
        merged_prompt = "\n\n".join(active_prompts)

        print(f"[AlohaPS] Combined {len(active_prompts)} active prompt(s). Total length: {len(merged_prompt)} chars.")
        return (merged_prompt,)
