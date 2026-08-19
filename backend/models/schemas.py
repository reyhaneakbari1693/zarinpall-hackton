from pydantic import BaseModel
from typing import List, Optional, Any, Dict

class OverviewResponse(BaseModel):
    status: str

class OpportunityResponse(BaseModel):
    status: str
