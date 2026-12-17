// frontend/app/blog/BlogIndexClient.tsx
import { Box, Heading, Text, SimpleGrid, Badge, HStack, Link as ChakraLink } from "@chakra-ui/react";
import NextLink from "next/link";
import { BLOG_POSTS, readingTime } from "@/lib/blogPosts";
import BlogVisual from "@/components/BlogVisual";

export default function BlogIndexClient() {
  const posts = BLOG_POSTS.slice().sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  return (
    <Box
      bg="background"
      backgroundImage="linear-gradient(to right in oklab, {colors.brand.100} 0%, {colors.background} 78%)"
      _dark={{ backgroundImage: "none" }}
      minH="100vh"
    >
      <Box
        pt={12}
        pb={10}
      >
        <Box maxW="1000px" mx="auto" px={4}>
          <Heading size="lg" color="text" mb={2}>PerchRole Blog</Heading>
          <Text color="muted">Notes on job search, hiring, and how PerchRole works.</Text>
        </Box>
      </Box>

      <Box maxW="1000px" mx="auto" px={4} pb={12}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
          {posts.map((post) => (
            <ChakraLink
              key={post.slug}
              asChild
              display="block"
              h="100%"
              borderRadius="card"
              _hover={{ textDecoration: "none" }}
              _focusVisible={{ outline: "2px solid", outlineColor: "brand.fg", outlineOffset: "3px" }}
            >
              <NextLink href={`/blog/${post.slug}`}>
                <Box
                  bg="surface"
                  p={6}
                  h="100%"
                  display="flex"
                  flexDirection="column"
                  borderRadius="card"
                  borderWidth="1px"
                  transition="box-shadow 0.15s ease, transform 0.15s ease"
                  _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
                  css={{
                    "@media (prefers-reduced-motion: reduce)": {
                      transition: "none",
                      "&:hover": { transform: "none" },
                    },
                  }}
                >
                  <Box mb={4}>
                    <BlogVisual flow={post.flow} variant="thumb" alt={post.coverAlt} src={post.coverImage} />
                  </Box>
                  <HStack justify="space-between" mb={3}>
                    <Badge colorPalette="brand" variant="subtle">{post.category}</Badge>
                    <Text fontSize="xs" color="muted">{readingTime(post.content)}</Text>
                  </HStack>
                  <Text fontSize="xs" color="muted" mb={2}>
                    {new Date(post.publishedAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      timeZone: "UTC",
                    })}
                  </Text>
                  <Heading size="md" color="text" mb={2}>{post.title}</Heading>
                  <Text color="muted" fontSize="sm" flex={1}>{post.excerpt}</Text>
                  <Text color="brand.fg" fontSize="sm" fontWeight="600" mt={4}>Read more →</Text>
                </Box>
              </NextLink>
            </ChakraLink>
          ))}
        </SimpleGrid>
      </Box>
    </Box>
  );
}