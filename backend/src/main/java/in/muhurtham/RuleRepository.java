package in.muhurtham;

import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

interface RuleRepository {
  JsonNode rules();
  JsonNode policy();
  JsonNode calendars();
}

@Component
final class FileRuleRepository implements RuleRepository {

  public JsonNode rules() {
    return RuleEngine.resource("rules.json").get("rules");
  }

  public JsonNode policy() {
    return RuleEngine.resource("policy.json");
  }

  public JsonNode calendars() {
    return RuleEngine.resource("drik-2027.json");
  }
}
