package dev.luna.frontend.infrastructure.rest;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

import java.io.InputStream;

@Path("/{route: (preview|trilhas|taro|biblioteca|perfil|lessons|trails|courses|modules)(/.*)?}")
public class FrontendResource {

    @GET
    @Produces(MediaType.TEXT_HTML)
    public InputStream index() {
        var index = FrontendResource.class.getResourceAsStream("/META-INF/resources/index.html");
        if (index == null) {
            throw new NotFoundException();
        }
        return index;
    }
}
