package in.muhurtham;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import org.apache.catalina.connector.Connector;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.tomcat.servlet.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
@ConditionalOnProperty(name = "muhurtham.wifi")
class WifiAccess {
  @Bean
  WebServerFactoryCustomizer<TomcatServletWebServerFactory> wifiListener(
      @Value("${muhurtham.wifi}") String host,
      @Value("${server.port}") int port) throws Exception {
    if (!host.matches("[0-9.]+")) throw new IllegalArgumentException("IPv4 address required");
    InetAddress address = InetAddress.getByName(host);
    if (!(address instanceof Inet4Address) || !address.isSiteLocalAddress()
        || NetworkInterface.getByInetAddress(address) == null) {
      throw new IllegalArgumentException("Use a private IPv4 address assigned to this Mac.");
    }
    return factory -> {
      Connector connector = new Connector();
      connector.setPort(port);
      if (!connector.setProperty("address", address.getHostAddress())) {
        throw new IllegalStateException("Cannot bind Wi-Fi address");
      }
      factory.addAdditionalConnectors(connector);
    };
  }
}
