"""
@author: Aloha ComfyUI Team
@title: Aloha Prompt Selector (alohaPS)
@nickname: alohaPS
@description: Interactive prompt selector node for ComfyUI with custom buttons and JSON persistent configuration.
"""

from .prompt_selector_node import AlohaPS

NODE_CLASS_MAPPINGS = {
    "alohaPS": AlohaPS
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "alohaPS": "alohaPS ✿"
}

WEB_DIRECTORY = "web"

__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]
